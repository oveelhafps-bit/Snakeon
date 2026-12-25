package com.oveelhagod.snakeon;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageInfo;
import android.graphics.Insets;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * O jogo inteiro é uma página só, que vem dentro do aplicativo e abre sem internet.
 * Com internet, a versão nova do site é baixada em segundo plano e entra na próxima vez que o jogo abrir.
 */
public final class MainActivity extends Activity {
    // endereço interno, reservado pelo Android para páginas que vêm dentro do aplicativo. Não pode mudar: o progresso fica guardado nele
    private static final String CASA = "appassets.androidplatform.net";
    private static final String PAGINA = "https://" + CASA + "/jogo/";
    private static final int WEBVIEW_MINIMO = 90;

    private FrameLayout raiz;
    private WebView web;
    private View capa; // o ícone fica na tela até o jogo aparecer
    private Loja loja;
    private SharedPreferences guarda;
    private boolean pronto, procurou, jogando;
    private volatile String margens = "0,0,0,0";

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        guarda = getSharedPreferences("jogo", MODE_PRIVATE);
        raiz = new FrameLayout(this);
        setContentView(raiz);
        Window w = getWindow();
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = w.getAttributes();
            p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            w.setAttributes(p);
        }
        telaCheia();
        raiz.setOnApplyWindowInsetsListener((v, in) -> { bordas(in); return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : in.consumeSystemWindowInsets(); });
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::aoVoltar);
        loja = new Loja(this, this::daLoja);
        abre();
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    private void abre() {
        if (BuildConfig.TESTE) WebView.setWebContentsDebuggingEnabled(true);
        try {
            web = new WebView(this);
        } catch (RuntimeException e) { // aparelho sem WebView, ou com ele sendo atualizado agora
            avisaWebView(true);
            return;
        }
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100); // a letra grande do sistema quebraria os botões do jogo
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.setBackgroundColor(0xFF14482F);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        if (Build.VERSION.SDK_INT >= 26) web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, true);
        web.setWebViewClient(new Cliente(qualVersao()));
        web.addJavascriptInterface(new Ponte(), "SnakeApp");
        raiz.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        capa = new View(this);
        capa.setBackgroundResource(R.drawable.abertura);
        capa.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);
        raiz.addView(capa, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        raiz.postDelayed(this::tiraCapa, 60000); // aconteça o que acontecer, ela não fica para sempre
        web.requestFocus();
        web.loadUrl(PAGINA);
        if (versaoWebView() < WEBVIEW_MINIMO) avisaWebView(false);
    }

    private void tiraCapa() {
        View v = capa;
        if (v == null) return;
        capa = null;
        v.animate().alpha(0f).setDuration(240).withEndAction(() -> { raiz.removeView(v); getWindow().setBackgroundDrawableResource(R.color.verde); }).start();
    }

    /* ---------- tela ---------- */
    private void telaCheia() {
        Window w = getWindow();
        View d = w.getDecorView();
        if (Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);
            WindowInsetsController c = d.getWindowInsetsController();
            if (c != null) {
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                c.hide(WindowInsets.Type.systemBars());
            }
        } else {
            d.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean foco) {
        super.onWindowFocusChanged(foco);
        if (foco) telaCheia();
    }

    /** Recorte da câmera e barras que o sistema não deixa esconder (tela dividida): o jogo desenha por baixo, mas afasta os botões. */
    private void bordas(WindowInsets in) {
        int t = 0, r = 0, b = 0, l = 0, teclado;
        if (Build.VERSION.SDK_INT >= 30) {
            Insets c = Insets.max(in.getInsets(WindowInsets.Type.displayCutout()), in.getInsets(WindowInsets.Type.systemBars()));
            t = c.top; r = c.right; b = c.bottom; l = c.left;
            teclado = in.isVisible(WindowInsets.Type.ime()) ? in.getInsets(WindowInsets.Type.ime()).bottom : 0;
        } else {
            if (Build.VERSION.SDK_INT >= 28) {
                DisplayCutout c = in.getDisplayCutout();
                if (c != null) { t = c.getSafeInsetTop(); r = c.getSafeInsetRight(); b = c.getSafeInsetBottom(); l = c.getSafeInsetLeft(); }
            }
            int baixo = in.getSystemWindowInsetBottom();
            teclado = baixo > in.getStableInsetBottom() + dp(60) ? baixo : 0;
        }
        float d = getResources().getDisplayMetrics().density;
        String m = Math.round(t / d) + "," + Math.round(r / d) + "," + Math.round((teclado > 0 ? 0 : b) / d) + "," + Math.round(l / d);
        if (!m.equals(margens)) { margens = m; js("window.__margens&&__margens(" + m + ")"); }
        sobeParaTeclado(teclado);
    }

    /** O teclado cobre a parte de baixo: em vez de espremer o jogo, sobe a tela até o campo aparecer. */
    private void sobeParaTeclado(int alto) {
        if (web == null) return;
        if (alto <= 0) { web.animate().translationY(0).setDuration(160).start(); return; }
        web.evaluateJavascript("(function(){var a=document.activeElement;return a&&/^(INPUT|TEXTAREA)$/.test(a.tagName)?a.getBoundingClientRect().bottom/innerHeight:0})()", v -> {
            if (web == null) return;
            float f;
            try { f = Float.parseFloat(v); } catch (NumberFormatException e) { return; }
            int h = web.getHeight(), livre = h - alto - dp(24);
            web.animate().translationY(-Math.min(alto, Math.max(0, f * h - livre))).setDuration(160).start();
        });
    }

    private void livraBordas() { // durante a partida, o dedo perto da borda guia a cobra em vez de acionar o gesto de voltar
        if (Build.VERSION.SDK_INT < 29 || web == null) return;
        int w = web.getWidth(), h = web.getHeight(), e = dp(40);
        web.setSystemGestureExclusionRects(jogando && w > 0 ? Arrays.asList(new Rect(0, 0, e, h), new Rect(w - e, 0, w, h)) : Collections.emptyList());
    }

    private int dp(int v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    /* ---------- botão Voltar ---------- */
    private void aoVoltar() {
        if (web == null || !pronto) { moveTaskToBack(true); return; }
        web.evaluateJavascript("window.__voltar?!!__voltar():false", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
    }

    @SuppressLint("GestureBackNavigation") // a partir do Android 13 quem cuida é o aviso registrado no começo
    @Override
    public void onBackPressed() { aoVoltar(); }

    /* ---------- vida do aplicativo ---------- */
    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause(); // o jogo percebe que ficou escondido, pausa e cala o som
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
        if (loja != null) loja.confere(false); // Pix aprovado enquanto o jogo estava fechado
    }

    @Override
    protected void onDestroy() {
        if (loja != null) loja.fecha();
        if (web != null) { raiz.removeView(web); web.destroy(); web = null; }
        super.onDestroy();
    }

    /* ---------- versão do jogo ---------- */
    private File baixada() { return new File(getFilesDir(), "jogo.html"); }

    /** Usa a versão baixada do site, a não ser que ela não tenha conseguido abrir da última vez ou seja mais velha que o aplicativo. */
    private byte[] qualVersao() {
        File f = baixada();
        boolean serve = f.exists() && guarda.getInt("aplicativo", 0) == BuildConfig.VERSION_CODE && !guarda.getBoolean("abrindo", false);
        if (serve) {
            try (InputStream i = new FileInputStream(f)) {
                byte[] d = tudo(i, 8 << 20);
                if (inteira(d)) { guarda.edit().putBoolean("abrindo", true).commit(); return d; }
            } catch (IOException e) { /* cai na versão que veio no aplicativo */ }
        }
        if (f.exists() && !f.delete()) f.deleteOnExit();
        guarda.edit().remove("abrindo").remove("marca").commit();
        return asset("jogo.html");
    }

    private void procuraNova() {
        if (procurou) return;
        procurou = true;
        Thread t = new Thread(() -> {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL(BuildConfig.NOVA).openConnection();
                c.setConnectTimeout(12000);
                c.setReadTimeout(25000);
                c.setRequestProperty("Cache-Control", "no-cache");
                String marca = guarda.getString("marca", null);
                if (marca != null) c.setRequestProperty("If-None-Match", marca);
                if (c.getResponseCode() != 200) return; // 304: já é a mais nova
                byte[] d;
                try (InputStream i = c.getInputStream()) { d = tudo(i, 8 << 20); }
                if (!inteira(d)) return;
                File tmp = new File(getFilesDir(), "jogo.tmp");
                try (FileOutputStream o = new FileOutputStream(tmp)) { o.write(d); o.getFD().sync(); }
                if (tmp.renameTo(baixada())) guarda.edit().putInt("aplicativo", BuildConfig.VERSION_CODE).putString("marca", c.getHeaderField("ETag")).commit();
            } catch (IOException e) { /* sem internet: tenta na próxima vez */ } finally { if (c != null) c.disconnect(); }
        }, "versao");
        t.setPriority(Thread.MIN_PRIORITY);
        t.start();
    }

    private static boolean inteira(byte[] d) {
        if (d.length < 100000) return false;
        String s = new String(d, StandardCharsets.UTF_8);
        return s.contains("<title>Snake.ON</title>") && s.contains("SnakeApp") && s.trim().endsWith("</html>");
    }

    private static byte[] tudo(InputStream i, int max) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream(1 << 19);
        byte[] b = new byte[16384];
        for (int n; (n = i.read(b)) > 0; ) { o.write(b, 0, n); if (o.size() > max) throw new IOException("grande demais"); }
        return o.toByteArray();
    }

    private byte[] asset(String nome) {
        try (InputStream i = getAssets().open(nome)) { return tudo(i, 8 << 20); } catch (IOException e) { throw new IllegalStateException(nome, e); }
    }

    /* ---------- página ---------- */
    private void js(String codigo) { if (web != null && pronto) web.evaluateJavascript(codigo, null); }

    private void daLoja(JSONObject j) { js("window.__loja&&__loja(" + j + ")"); }

    private void abreFora(Uri u) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (ActivityNotFoundException e) { /* celular sem navegador */ }
    }

    private int versaoWebView() {
        if (Build.VERSION.SDK_INT < 26) return WEBVIEW_MINIMO;
        PackageInfo p = WebView.getCurrentWebViewPackage();
        if (p == null || p.versionName == null) return 0;
        try { return Integer.parseInt(p.versionName.split("\\.")[0]); } catch (NumberFormatException e) { return WEBVIEW_MINIMO; }
    }

    private void avisaWebView(boolean sai) {
        AlertDialog.Builder a = new AlertDialog.Builder(this).setTitle(R.string.wv_titulo).setMessage(R.string.wv_texto).setCancelable(!sai)
                .setPositiveButton(R.string.wv_atualizar, (d, i) -> { abreFora(Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview")); if (sai) finish(); });
        a.setNegativeButton(R.string.wv_depois, (d, i) -> { if (sai) finish(); });
        a.show();
    }

    private final class Cliente extends WebViewClient {
        private final byte[] jogo;

        Cliente(byte[] jogo) { this.jogo = jogo; }

        /** A página, a letra e a biblioteca do modo online saem de dentro do aplicativo. O resto (partida com amigos) vai pela internet. */
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
            Uri u = q.getUrl();
            String host = String.valueOf(u.getHost()), caminho = String.valueOf(u.getPath());
            if (host.equals(CASA)) return caminho.equals("/jogo/") ? manda("text/html", jogo) : new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
            if (host.equals("fonts.googleapis.com")) return manda("text/css", asset("letra.css"));
            if (host.equals("fonts.gstatic.com")) return manda("font/woff2", asset("fredoka.woff2"));
            if (host.equals("cdn.jsdelivr.net") && caminho.equals("/npm/peerjs@1.5.5/dist/peerjs.min.js")) return manda("text/javascript", asset("peerjs.min.js"));
            return null;
        }

        @Override
        public void onPageFinished(WebView v, String url) { raiz.postDelayed(MainActivity.this::tiraCapa, 12000); } // abriu e não avisou que está pronta: mostra mesmo assim

        private WebResourceResponse manda(String tipo, byte[] d) {
            Map<String, String> h = new HashMap<>();
            h.put("Access-Control-Allow-Origin", "*");
            h.put("Cache-Control", "no-store");
            return new WebResourceResponse(tipo, tipo.startsWith("font") ? null : "utf-8", 200, "OK", h, new ByteArrayInputStream(d));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) { // WhatsApp, política de privacidade e outros endereços abrem fora do jogo
            if (CASA.equals(q.getUrl().getHost())) return false;
            abreFora(q.getUrl());
            return true;
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { // o celular ficou sem memória: abre de novo em vez de fechar com erro
            if (v == web) { raiz.removeView(web); web.destroy(); web = null; pronto = false; recreate(); }
            return true;
        }
    }

    /** O que a página pode pedir ao celular. Chega por outra linha de execução, por isso o runOnUiThread. */
    private final class Ponte {
        @JavascriptInterface
        public void pronto() {
            runOnUiThread(() -> {
                pronto = true;
                guarda.edit().putBoolean("abrindo", false).apply();
                js("window.__margens&&__margens(" + margens + ")");
                tiraCapa();
                procuraNova();
            });
        }

        @JavascriptInterface
        public String margens() { return margens; }

        @JavascriptInterface
        public String versao() { return BuildConfig.VERSION_NAME; }

        @SuppressLint("SourceLockedOrientationActivity") // a pessoa escolhe em Ajustes; em Automática, segue o celular
        @JavascriptInterface
        public void tela(String t) {
            runOnUiThread(() -> setRequestedOrientation("land".equals(t) ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : "port".equals(t) ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT : ActivityInfo.SCREEN_ORIENTATION_FULL_USER));
        }

        @JavascriptInterface
        public void jogando(boolean on) {
            runOnUiThread(() -> {
                jogando = on;
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                livraBordas();
            });
        }

        @JavascriptInterface
        public void compartilhar(String texto) {
            runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, texto), getString(R.string.enviar))));
        }

        @JavascriptInterface
        public boolean copiar(String texto) {
            ClipboardManager c = (ClipboardManager) getSystemService(CLIPBOARD_SERVICE);
            if (c == null) return false;
            c.setPrimaryClip(ClipData.newPlainText("Snake.ON", texto));
            return true;
        }

        @JavascriptInterface
        public void loja(String json) {
            List<String> l = new ArrayList<>();
            try { JSONArray a = new JSONArray(json); for (int i = 0; i < a.length(); i++) l.add(a.getString(i)); } catch (JSONException e) { return; }
            runOnUiThread(() -> loja.abre(l));
        }

        @JavascriptInterface
        public void comprar(String id) { runOnUiThread(() -> loja.compra(id)); }

        @JavascriptInterface
        public void restaurar() { runOnUiThread(() -> loja.confere(true)); }
    }
}
