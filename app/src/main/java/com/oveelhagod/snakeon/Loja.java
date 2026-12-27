package com.oveelhagod.snakeon;

import android.app.Activity;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Consumer;

/**
 * Compras pelo Google Play. A página manda a lista de produtos que conhece (skin_ouro, efeito_neve...) e recebe de volta os que existem na Play Console, com o preço.
 * Cada item é comprado uma vez e fica na conta Google da pessoa: volta sozinho em aparelho novo.
 */
final class Loja implements PurchasesUpdatedListener {
    interface Recado { void manda(JSONObject j); }

    private static final int LOTE = 20;
    private final Activity tela;
    private final Recado recado;
    private final List<String> ids = new ArrayList<>();
    private final Map<String, ProductDetails> itens = new HashMap<>();
    private final JSONObject precos = new JSONObject();
    private BillingClient c;

    Loja(Activity tela, Recado recado) { this.tela = tela; this.recado = recado; }

    void abre(List<String> l) {
        ids.clear();
        ids.addAll(l);
        liga(ok -> { if (ok) { busca(); confere(false); } });
    }

    void fecha() { if (c != null) { c.endConnection(); c = null; } }

    private void liga(Consumer<Boolean> depois) {
        if (c != null && c.isReady()) { depois.accept(true); return; }
        if (c == null) c = BillingClient.newBuilder(tela).setListener(this).enableAutoServiceReconnection()
                .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build()).build();
        c.startConnection(new BillingClientStateListener() {
            @Override
            public void onBillingSetupFinished(BillingResult r) { tela.runOnUiThread(() -> depois.accept(bom(r))); }

            @Override
            public void onBillingServiceDisconnected() { /* a biblioteca religa sozinha na próxima chamada */ }
        });
    }

    private static boolean bom(BillingResult r) { return r.getResponseCode() == BillingClient.BillingResponseCode.OK; }

    private void busca() {
        for (int i = 0; i < ids.size(); i += LOTE) {
            List<QueryProductDetailsParams.Product> p = new ArrayList<>();
            for (String id : ids.subList(i, Math.min(ids.size(), i + LOTE))) p.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(BillingClient.ProductType.INAPP).build());
            c.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(p).build(), (r, q) -> {
                if (!bom(r)) return;
                List<ProductDetails> l = q.getProductDetailsList();
                tela.runOnUiThread(() -> {
                    for (ProductDetails d : l) {
                        ProductDetails.OneTimePurchaseOfferDetails o = oferta(d);
                        if (o == null) continue;
                        itens.put(d.getProductId(), d);
                        poe(precos, d.getProductId(), o.getFormattedPrice());
                    }
                    if (!l.isEmpty()) manda("produtos", "lista", precos);
                });
            });
        }
    }

    private static ProductDetails.OneTimePurchaseOfferDetails oferta(ProductDetails d) {
        ProductDetails.OneTimePurchaseOfferDetails o = d.getOneTimePurchaseOfferDetails();
        if (o != null) return o;
        List<ProductDetails.OneTimePurchaseOfferDetails> l = d.getOneTimePurchaseOfferDetailsList();
        return l == null || l.isEmpty() ? null : l.get(0);
    }

    void compra(String id) {
        ProductDetails d = itens.get(id);
        if (d == null) { erro(BillingClient.BillingResponseCode.ITEM_UNAVAILABLE); return; }
        liga(ok -> {
            if (!ok) { erro(BillingClient.BillingResponseCode.SERVICE_UNAVAILABLE); return; }
            BillingFlowParams.ProductDetailsParams.Builder p = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d);
            ProductDetails.OneTimePurchaseOfferDetails o = oferta(d);
            if (o != null && o.getOfferToken() != null && !o.getOfferToken().isEmpty()) p.setOfferToken(o.getOfferToken());
            BillingResult r = c.launchBillingFlow(tela, BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(p.build())).build());
            if (r.getResponseCode() == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) confere(true);
            else if (!bom(r)) erro(r.getResponseCode());
        });
    }

    /** Resultado da janela de compra do Google. */
    @Override
    public void onPurchasesUpdated(BillingResult r, List<Purchase> l) {
        tela.runOnUiThread(() -> {
            int n = r.getResponseCode();
            if (bom(r) && l != null) entrega(l, false);
            else if (n == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) confere(true);
            else if (n == BillingClient.BillingResponseCode.USER_CANCELED) manda("cancelou", null, null);
            else erro(n);
        });
    }

    /** Confere o que a conta Google já comprou. pedido: foi a pessoa que tocou em Restaurar compras. */
    void confere(boolean pedido) {
        if (ids.isEmpty()) return;
        liga(ok -> {
            if (!ok) { if (pedido) erro(BillingClient.BillingResponseCode.SERVICE_UNAVAILABLE); return; }
            c.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(), (r, l) -> tela.runOnUiThread(() -> {
                if (bom(r)) entrega(l, pedido); else if (pedido) erro(r.getResponseCode());
            }));
        });
    }

    private void entrega(List<Purchase> l, boolean pedido) {
        JSONArray novas = new JSONArray(), antigas = new JSONArray(), espera = new JSONArray(), provas = new JSONArray();
        for (Purchase p : l) {
            if (p.getPurchaseState() == Purchase.PurchaseState.PENDING) { for (String id : p.getProducts()) espera.put(id); continue; }
            if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
            for (String id : p.getProducts()) (p.isAcknowledged() ? antigas : novas).put(id);
            for (String id : p.getProducts()) { JSONObject v = new JSONObject(); poe(v, "id", id); poe(v, "json", p.getOriginalJson()); poe(v, "sig", p.getSignature()); provas.put(v); } // a assinatura do Google, para o servidor do jogo trocar por um recibo
            if (!p.isAcknowledged()) c.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(), r -> { }); // sem essa confirmação o Google devolve o dinheiro em 3 dias; se falhar, a próxima conferência repete
        }
        if (novas.length() > 0) { JSONObject j = novo("seu"); poe(j, "ids", novas); poe(j, "novo", true); poe(j, "provas", provas); recado.manda(j); }
        if (antigas.length() > 0 || pedido) { JSONObject j = novo("seu"); poe(j, "ids", antigas); poe(j, "pedido", pedido && novas.length() == 0); poe(j, "provas", provas); recado.manda(j); }
        if (espera.length() > 0 && !avisouEspera) { avisouEspera = true; manda("pendente", "ids", espera); }
    }

    private boolean avisouEspera;

    private void erro(int n) {
        JSONObject j = novo("erro");
        poe(j, "net", n == BillingClient.BillingResponseCode.SERVICE_UNAVAILABLE || n == BillingClient.BillingResponseCode.NETWORK_ERROR || n == BillingClient.BillingResponseCode.SERVICE_DISCONNECTED);
        poe(j, "n", n);
        recado.manda(j);
    }

    private void manda(String t, String nome, Object v) {
        JSONObject j = novo(t);
        if (nome != null) poe(j, nome, v);
        recado.manda(j);
    }

    private static JSONObject novo(String t) { JSONObject j = new JSONObject(); poe(j, "t", t); return j; }

    private static void poe(JSONObject j, String n, Object v) { try { j.put(n, v); } catch (JSONException e) { /* só falha com número inválido */ } }
}
