# monta a página do passo a passo com os textos da loja: python3 montar.py
import json, html, os
D = '/home/claude/play/'; T = json.load(open(D + 'loja/textos.json')); P = json.load(open(D + 'loja/produtos.json'))
E = lambda s: html.escape(s, quote=False)
SITE = 'https://www.snakeon.com.br/'; PRIV = SITE + 'privacidade/'; G = 'https://support.google.com/googleplay/android-developer/answer/'
n = [0]
def cp(txt, nome, longo=False):  # valor com botão de copiar
    n[0] += 1; i = f'c{n[0]}'
    return f'<div class="cp{" longo" if longo else ""}"><span class="v" id="{i}">{E(txt)}</span><button type="button" data-c="{i}" aria-label="Copiar {E(nome)}">Copiar</button></div>'
def qa(l): return '<dl>' + ''.join(f'<div><dt>{q}</dt><dd>{a}</dd></div>' for q, a in l) + '</dl>'
def campo(nome, txt, longo=False): return f'<div class="campo"><b>{E(nome)}</b>{cp(txt, nome, longo)}</div>'
def ol(l): return '<ol class="mini">' + ''.join(f'<li>{x}</li>' for x in l) + '</ol>'
def fonte(num, txt): return f'<p class="fonte">Regra do Google: <a href="{G}{num}?hl=pt-BR" target="_blank" rel="noopener">{txt}</a></p>'
NOTAS = f"<pt-BR>\n{T['novidades']}\n</pt-BR>"

M1 = 'Fala! Estou colocando meu jogo da cobrinha, o Snake.ON, na Play Store. O Google só libera depois que 12 pessoas com Android testam por 14 dias. Topa ser uma delas? É de graça e não dá trabalho. Me manda o e-mail do Gmail que você usa na Play Store do celular.'
M2 = 'Valeu por topar! Faz assim:\n\n1. Abre este link no celular Android, com o mesmo Gmail que você me passou: {LINK}\n2. Toca para participar do teste\n3. Toca no link da Play Store que aparece e instala o Snake.ON\n4. Joga um pouco de vez em quando nos próximos 14 dias\n5. Se quiser testar a loja de skins, escolhe o cartão de teste do Google, que não cobra nada\n\nNão desinstala nem sai do teste antes dos 14 dias, senão a contagem pode voltar. Se der erro ou tiver algo ruim, me manda print aqui.'
M3 = 'Passou metade do teste do Snake.ON! Me conta rapidinho, que o Google pede isso: qual modo você mais jogou? Travou ou deu erro alguma vez? O que você mudaria? E segura mais uns dias sem desinstalar, falta pouco.'
def zap(i, txt):
    return f'<div class="zap"><p class="v" id="{i}">{E(txt)}</p><div class="bt"><button type="button" data-c="{i}">Copiar</button><a data-z="{i}" href="https://wa.me/" target="_blank" rel="noopener">Abrir no WhatsApp</a></div></div>'

ALT = [('Ícone', 'Cobrinha verde em forma de S com uma maçã na ponta da cauda, sobre fundo xadrez verde.'), ('Imagem de destaque', 'Nome Snake.ON entre duas cobras coloridas e frutas, num gramado xadrez.'),
 ('1-livre', 'Partida no modo Livre 360°: cobras coloridas num gramado com pedras, joystick e ranking da partida.'), ('2-fugitivo', 'Modo Fugitivo: cobra azul foge de duas caçadoras à noite, entre pedras, com o relógio marcando 1:08.'),
 ('3-online', 'Partida online com Léo, Duda e Rafa, com reações e o código da sala.'), ('4-tesouro', 'Caça ao tesouro na praia: duas cobras disputam um baú.'),
 ('5-zona', 'Zona que fecha no fundo do mar: várias cobras grandes e o aviso de que restam 9.'), ('6-duelo', 'Duelo no mesmo celular, com um joystick em cima e outro embaixo.'),
 ('7-minha-cobra', 'Tela para criar a própria cobra, com cores para cabeça, rabo e contorno.'), ('8-classico', 'Modo clássico: cobra de quatro direções num fundo verde que lembra os celulares antigos.')]
for k, v in ALT: assert len(v) <= 140, (k, len(v))

def reais(c): return 'R$ ' + f'{c/100:.2f}'.replace('.', ',')
def prod(i, nome, c):
    if i.startswith('passe_'): t = 'Passe ' + nome; d = 'Abre a trilha paga da temporada, com itens de aparência e moedas. Os prêmios abrem conforme você sobe de nível jogando.'; return f'<li><div class="pn"><b>{E(t)}</b><span>{reais(c)}</span></div>{cp(i, "código de " + t)}{cp(d, "descrição de " + t)}</li>'
    sk = i.startswith('skin_'); t = ('Skin ' if sk else 'Efeito ') + nome; d = f'Muda o visual da sua cobra para {nome}. Só aparência: não dá vantagem na partida.' if sk else f'Deixa um rastro de {nome.lower()} atrás da sua cobra. Só aparência: não dá vantagem na partida.'
    return f'<li><div class="pn"><b>{E(t)}</b><span>{reais(c)}</span></div>{cp(i, "código de " + t)}{cp(d, "descrição de " + t)}</li>'

PASSOS = [
 ('Crie a conta de desenvolvedor', '20 minutos no PC e US$ 25, pagos uma vez só', f'''
<p><a class="bt1" href="https://play.google.com/console/signup" target="_blank" rel="noopener">Abrir o cadastro</a></p>
{qa([('Tipo de conta', 'Pessoal, para você mesmo'), ('Nome do desenvolvedor', cp('oveelhagod', 'nome do desenvolvedor')), ('E-mail para os usuários', 'Um e-mail novo, só para o jogo. Ele fica visível na loja'), ('Site', cp(SITE, 'endereço do site')), ('Quantos apps vai publicar', '1'), ('Vai ganhar dinheiro com eles?', 'Sim, com vendas dentro do jogo')])}
<p>O nome e o endereço do perfil para pagamentos têm de ser os do seu documento. A loja mostra o nome, o país e esse e-mail. Como o jogo vai vender, mostra também o seu endereço completo e o telefone. Isso não dá para esconder.</p>
<p>Pague os US$ 25 com um cartão do Brasil, para a conta ficar em reais.</p>
<p>Depois do pagamento, o Google pede foto do seu documento. A resposta pode levar alguns dias. Quem abre a conta precisa ter 18 anos ou mais.</p>
{fonte('13628312', 'dados pedidos para abrir a conta')}'''),
 ('Confirme um celular Android', '1 minuto, no celular de um amigo', f'''
<p>O Google quer ver a sua conta aberta num Android de verdade, com Android 10 ou mais novo. Emulador não passa.</p>
{ol(['No celular do amigo, instale o aplicativo <b>Google Play Console</b>.', 'Entre nele com a sua conta de desenvolvedor.', 'Toque no aviso para verificar o aparelho e vá até o fim.', 'Tire a sua conta do celular dele, em Configurações, Contas.'])}
{fonte('14316361', 'verificação do aparelho')}'''),
 ('Crie o jogo no Play Console', '2 minutos, em Criar app', f'''
<p><a class="bt1" href="https://play.google.com/console" target="_blank" rel="noopener">Abrir o Play Console</a></p>
{qa([('Nome do app', cp(T['titulo'], 'nome do app')), ('Idioma padrão', 'Português (Brasil)'), ('App ou jogo', 'Jogo'), ('Gratuito ou pago', 'Gratuito')])}
<p>No fim há duas declarações do Google para você ler e aceitar. Um jogo gratuito não pode virar pago depois, mas vender skins dentro dele continua possível.</p>'''),
 ('Responda aos formulários', '20 minutos, em Política, Conteúdo do app', f'''
{qa([('Política de privacidade', cp(PRIV, 'endereço da política de privacidade')), ('Acesso ao app', 'Tudo funciona sem login nem acesso especial'), ('Anúncios', 'Não tem anúncios'), ('Público-alvo', '13 a 15 anos, 16 e 17 anos, e 18 anos ou mais'), ('Pode atrair crianças sem querer?', 'Sim, porque as cobrinhas são desenhadas. A loja pode avisar que o jogo não foi feito para crianças, e tudo bem'), ('Segurança dos dados: coleta?', 'Sim, por causa do ranking online e do recibo das compras'), ('Compartilha com outras empresas?', 'Não. O apelido e os pontos aparecem no ranking do próprio jogo, e o jogo avisa disso'), ('Quais dados', 'Nome (o apelido), IDs de usuários (o código do ranking), Outras ações no app (os pontos) e Histórico de compras (o recibo)'), ('São obrigatórios?', 'Opcionais: dá para desligar o ranking em Ajustes, e a compra é escolha da pessoa'), ('Para que servem', 'Funcionalidade do app. No código do ranking, marque também Prevenção a fraudes'), ('Criptografados no caminho?', 'Sim'), ('Dá para pedir a exclusão?', 'Sim, em Ajustes, Ranking online, ou pelo WhatsApp da política'), ('Dá para criar conta no app?', 'Não'), ('ID de publicidade', 'Não usa'), ('App de notícias', 'Não'), ('App do governo', 'Não'), ('Recursos financeiros', 'Nenhum'), ('Recursos de saúde', 'Nenhum')])}
<h3>Classificação do conteúdo</h3>
<p>Escolha a categoria Jogo e responda pelo que o jogo é:</p>
{qa([('Violência', 'Sim, leve: cobras de desenho que somem quando batem. Sem sangue e sem pessoas'), ('Medo, sexo, palavrão, drogas, humor grosseiro', 'Não'), ('Apostas ou cassino', 'Não'), ('Caixas surpresa pagas', 'Não. O baú do jogo usa só moedas ganhas jogando'), ('Os jogadores interagem?', 'Sim, em salas com código e no ranking online. Não há conversa: aparecem só o apelido, a skin, os pontos e quatro reações prontas. Quem cria a sala pode expulsar alguém, e o desenvolvedor pode bloquear apelidos no ranking'), ('Mostra a localização aos outros?', 'Não'), ('Vende itens digitais?', 'Sim, skins e efeitos que só mudam a aparência')])}
{fonte('9859455', 'formulários de conteúdo do app')}'''),
 ('Escolha a categoria e o contato', '2 minutos, em Presença na loja, Configurações da loja', f'''
{qa([('Tipo e categoria', 'Jogo, Arcade'), ('Tags', 'Arcade e Casual, mais as que combinarem entre as sugeridas'), ('E-mail', 'O mesmo do passo 1'), ('Telefone', 'Opcional. Se colocar, fica público'), ('Site', cp(SITE, 'endereço do site'))])}'''),
 ('Monte a página do jogo', '10 minutos, em Presença na loja, Página principal do app', f'''
{campo('Nome do app', T['titulo'])}
{campo('Descrição curta', T['curta'])}
{campo('Descrição completa', T['longa'], True)}
<h3>Imagens</h3>
<p>Estão no arquivo de imagens. No PC, clique nele com o botão direito e escolha Extrair tudo.</p>
{qa([('Ícone do app', 'icone-512.png'), ('Imagem de destaque', 'imagem-de-destaque.png'), ('Celular', 'As 8 da pasta celular, na ordem dos números. Uma cobra passa por trás de todas e fora de ordem ela quebra'), ('Tablet de 7 polegadas', 'As 4 da pasta tablet7'), ('Tablet de 10 polegadas', 'As 4 da pasta tablet10'), ('Vídeo', 'Deixe em branco')])}
<details class="extra"><summary>Descrições das imagens para quem não enxerga (opcional)</summary>{qa([(k, cp(v, 'descrição de ' + k)) for k, v in ALT])}</details>
{fonte('9866151', 'tamanhos e regras das imagens')}'''),
 ('Veja o jogo num celular de verdade', '10 minutos, em Testar e lançar, Teste interno', f'''
{ol(['Crie uma versão nova e aceite a assinatura do Google, que já vem marcada.', 'Envie o arquivo <b>snakeon.aab</b>.', 'Cole as notas da versão, que estão aqui embaixo.', 'Em Testadores, crie a lista <b>Amigos</b> com o Gmail de cada um.', 'Copie o link do teste, mande para um amigo só e peça para ele instalar.'])}
{campo('Notas da versão', NOTAS, True)}
<p>Peça para ele conferir quatro coisas: o jogo abre, o som toca, o joystick responde e vocês dois conseguem jogar na mesma sala, ele no Android e você no iPhone. Se algo falhar, me mande o print.</p>
<p>Esse teste não espera revisão, mas o primeiro link pode levar algumas horas para funcionar. Ele não conta para os 14 dias.</p>'''),
 ('Ligue as vendas', '40 minutos, depois de enviar o aplicativo no passo 7', f'''
<p>O aplicativo já sabe vender. Cada skin, cada efeito e o passe aparecem no jogo sozinhos, assim que o produto existe no Play Console. Cada temporada nova do passe pede um produto novo. Eu posso preencher os 26 com você, no navegador do PC.</p>
{ol(['Em Configurações, Perfil para pagamentos, crie o perfil de comerciante e cadastre a conta do banco que vai receber.', 'Em Contas de desenvolvedor associadas, crie o grupo de contas e aceite a taxa de 15%. Ela não vem ligada: sem isso, o Google fica com 30%.', 'Em Monetizar com o Google Play, Produtos, Produtos únicos, crie um produto por vez, com o código, o nome e a descrição daqui. O código não pode ser trocado depois.', 'Em cada produto, crie a opção de compra com o código <b>comprar</b> e o tipo Comprar, coloque o preço do Brasil e ative.', 'Em Configurações, Teste de licença, marque a lista <b>Amigos</b>. Assim eles testam a compra sem pagar.'])}
<details class="extra"><summary>Ver os 26 produtos com código, descrição e preço</summary><ul class="prod">{''.join(prod(*p) for p in P)}</ul></details>
<h3>Como o dinheiro chega</h3>
<p>A pessoa toca no preço e o Google abre a janela de pagamento dele. O Google cobra, fica com 15% e deposita o resto na sua conta por volta do dia 15 do mês seguinte. Numa skin de R$ 12,90, sobram cerca de R$ 11 para você, antes dos seus impostos.</p>
<p>No aplicativo só vale o pagamento do Google, porque no Brasil ele não deixa jogos usarem outro sistema. O Mercado Pago fica só no site.</p>
{fonte('10632485', 'taxa de 15%')}
{fonte('16430488', 'produtos únicos')}'''),
 ('Faça o teste com 12 amigos', '14 dias, em Testar e lançar, Teste fechado', f'''
{ol(['Crie a faixa de teste fechado e escolha o Brasil como país.', 'Marque a lista <b>Amigos</b> e coloque o seu e-mail para receber opiniões.', 'Crie a versão e, em vez de enviar o arquivo de novo, escolha <b>Adicionar da biblioteca</b>.', 'Abra a Visão geral da publicação e envie para revisão. O Google confere antes de liberar, e isso pode levar alguns dias.', 'Quando liberar, copie o link para participar e mande aos amigos.'])}
<p>Chame 15 pessoas. Os 14 dias só contam com 12 participando ao mesmo tempo, sem pausa, e sempre alguém desinstala. Escolha gente que vai mesmo jogar: no passo 10 o Google pergunta o que eles acharam.</p>
<h3>Mensagens para o WhatsApp</h3>
<p>Primeiro, para pedir o e-mail:</p>{zap('m1', M1)}
<p>Depois, com o link do teste:</p>
<label for="link">Cole aqui o link do Play Console</label><input id="link" type="url" inputmode="url" autocomplete="off" placeholder="https://play.google.com/apps/testing/…">
{zap('m2', M2)}
<p>E no sétimo dia:</p>{zap('m3', M3)}
{fonte('14151465', 'teste com 12 pessoas por 14 dias')}'''),
 ('Peça a liberação', '10 minutos, depois dos 14 dias', f'''
<p>No Painel aparece o botão para solicitar acesso à produção, com três blocos de perguntas. Responda com o que aconteceu de verdade no teste.</p>
{campo('Como você achou os testadores', 'Convidei amigos que usam Android, pelo WhatsApp.')}
{campo('Público do jogo', 'Pessoas a partir de 13 anos que gostam de jogos rápidos de arcade, para jogar sozinhas ou com amigos.')}
{campo('O que o jogo oferece', 'O jogo da cobrinha com movimento para todo lado, doze modos e partidas online por código entre amigos. Funciona sem internet, sem anúncios e sem cadastro.')}
<p>Outras perguntas pedem o que os testadores fizeram, o que falaram e o que mudou no jogo por causa disso. Cole aqui na conversa as respostas deles: eu corrijo o que for preciso e escrevo essa parte com você.</p>
<p>A resposta costuma sair em até 7 dias.</p>'''),
 ('Coloque na loja', '5 minutos, em Testar e lançar, Produção', f'''
{ol(['Crie a versão de produção e escolha <b>Adicionar da biblioteca</b>.', 'Cole as mesmas notas da versão.', 'Escolha o Brasil. O jogo está só em português, e outros países pedem mais formulários.', 'Envie para revisão na Visão geral da publicação.'])}
<p>Quando o Google aprovar, o Snake.ON aparece na busca da Play Store. Me avise: eu coloco o botão da loja no site do jogo.</p>''')]

CSS = '''
:root{color-scheme:light dark;--bg:light-dark(#fff,#0c1d14);--ink:light-dark(#10301f,#e9f5dc);--sub:light-dark(#476352,#a9c4ae);--a:light-dark(#a9d95f,#1f5434);--b:light-dark(#9fd055,#1b4c2f);--f:light-dark(#eef7dc,#14301f);--l:light-dark(#cfe3b0,#29513a);--v:light-dark(#17613a,#8fdc78);--am:#ffc93c}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.5 Fredoka,ui-rounded,system-ui,sans-serif;overflow-x:clip}
h1,h2,h3{margin:0;line-height:1.08;font-weight:700;text-wrap:balance}h2{font-size:30px;margin:52px 0 10px}h3{font-size:21px;margin:28px 0 8px}
p{margin:0 0 14px;max-width:66ch}a{color:var(--v);font-weight:500;text-underline-offset:4px}
.w{max-width:820px;margin:0 auto;padding-inline:20px}
button,.bt1,.zap a{font:600 16px/1 Fredoka,system-ui,sans-serif;min-height:44px;padding:0 18px;border-radius:14px;border:0;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;text-decoration:none}
:focus-visible{outline:3px solid var(--v);outline-offset:3px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
'''
CAB = '''<style>
.topo{background:conic-gradient(var(--b) 25%,var(--a) 0 50%,var(--b) 0 75%,var(--a) 0) 50% 0/112px 112px;padding:44px 0 0}
.topo h1{font-size:clamp(36px,8vw,56px);letter-spacing:-.01em;margin-bottom:12px}.topo p{font-size:19px;font-weight:500;max-width:36em}
#trilha{display:block;width:100%;height:132px;margin-top:6px}
#conta{font-weight:600}
</style>'''
CORPO = '''<style>
.arq{list-style:none;margin:0;padding:0;border-top:2px solid var(--l)}.arq li{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:4px 24px;padding:14px 0;border-bottom:2px solid var(--l)}.arq b{overflow-wrap:anywhere}
.passos{margin:0;padding:0;list-style:none}.passos>li{border-top:2px solid var(--l)}.passos>li:last-child{border-bottom:2px solid var(--l)}
.passos>li>details>summary{display:grid;grid-template-columns:52px minmax(0,1fr) 26px;gap:16px;align-items:center;padding:16px 0;cursor:pointer;list-style:none}summary::-webkit-details-marker{display:none}
.num{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:var(--f);font-size:23px;font-weight:700}
.feito .num{background:var(--v);color:var(--bg)}.passos h2{font-size:24px;margin:0 0 3px}.tempo{color:var(--sub);font-size:16px;line-height:1.35}
.passos>li>details>summary::after{content:"";width:11px;height:11px;border:solid var(--sub);border-width:0 3px 3px 0;transform:rotate(45deg);justify-self:center;margin-top:-6px;transition:transform .2s}.passos>li>details[open]>summary::after{transform:rotate(-135deg);margin-top:6px}
.dentro{padding:4px 0 28px 68px}
dl{margin:0 0 18px;border-top:1px solid var(--l)}dl>div{display:grid;grid-template-columns:minmax(0,220px) minmax(0,1fr);gap:4px 20px;padding:11px 0;border-bottom:1px solid var(--l)}dt{color:var(--sub)}dd{margin:0;font-weight:600}
.cp{display:flex;gap:12px;align-items:center;justify-content:space-between}.v{overflow-wrap:anywhere;white-space:pre-wrap}.cp button,.zap button{background:var(--f);color:var(--ink);flex:none}.cp button:hover,.zap button:hover{background:var(--l)}
.campo{margin:0 0 16px}.campo>b{display:block;color:var(--sub);font-weight:400;margin-bottom:4px}.campo .cp{background:var(--f);border-radius:18px;padding:12px 12px 12px 18px;font-weight:600}.campo .cp button{background:var(--am);color:#3d2700}
.campo .longo{display:block;position:relative;font-weight:400;padding:18px}.campo .longo button{display:flex;margin-top:14px;width:100%}
.mini{margin:0 0 18px;padding-left:24px;max-width:66ch}.mini li{margin:7px 0;padding-left:4px}.mini li::marker{font-weight:700;color:var(--v)}
.bt1,.ok{background:var(--am);color:#3d2700;box-shadow:0 4px 0 #b37a00;min-height:50px;padding:0 24px;font-size:18px}.ok{margin-top:10px}.feito .ok{background:var(--f);color:var(--ink);box-shadow:none}
.fonte{font-size:15px;color:var(--sub);margin-top:4px}
.zap{background:var(--f);border-radius:4px 20px 20px 20px;padding:16px 18px;margin:0 0 20px;max-width:560px}.zap p{margin:0 0 14px}.zap .bt{display:flex;flex-wrap:wrap;gap:10px}.zap button{background:var(--am);color:#3d2700}.zap a{border:2px solid var(--l);color:var(--ink)}
label{display:block;margin:0 0 6px;font-weight:600}input{width:100%;max-width:560px;font:400 16px/1.3 Fredoka,system-ui,sans-serif;min-height:48px;padding:0 16px;border-radius:14px;border:2px solid var(--l);background:var(--bg);color:var(--ink);margin-bottom:14px}
.extra{margin:0 0 18px}.extra>summary{cursor:pointer;font-weight:600;color:var(--v);padding:10px 0;list-style:none;text-decoration:underline;text-underline-offset:4px}
.prod{list-style:none;margin:14px 0 0;padding:0}.prod li{padding:14px 0;border-top:1px solid var(--l)}.pn{display:flex;justify-content:space-between;gap:16px;font-size:18px;margin-bottom:4px}.pn span{font-weight:600}.prod .cp{padding:3px 0;font-size:16px}
.src{padding-left:22px}.src li{margin:6px 0}footer{height:60px}
@media(max-width:620px){.arq li,dl>div{grid-template-columns:minmax(0,1fr)}.dentro{padding-left:0}.passos h2{font-size:21px}.passos>li>details>summary{grid-template-columns:44px minmax(0,1fr) 22px;gap:12px}.num{width:44px;height:44px;font-size:20px}h2{font-size:27px}}
</style>'''
lis = ''.join(f'''<li data-p="{i}"><details id="p{i}"><summary><span class="num">{i}</span><span><h2>{t}</h2><span class="tempo">{q}</span></span></summary><div class="dentro">{c}
<button type="button" class="ok" data-ok="{i}">Marcar como feito</button></div></details></li>''' for i, (t, q, c) in enumerate(PASSOS, 1))
FONTES = [('11926878', 'Versão do Android exigida para enviar'), ('13628312', 'Dados pedidos para abrir a conta'), ('14316361', 'Verificação do aparelho'), ('14151465', 'Teste com 12 pessoas por 14 dias'), ('9859455', 'Formulários de conteúdo do app'), ('9867159', 'Público-alvo'), ('10787469', 'Segurança dos dados'), ('9866151', 'Imagens da loja'), ('9858738', 'Vendas dentro do aplicativo'), ('16430488', 'Produtos únicos'), ('112622', 'Taxas do Google'), ('10632485', 'Como pedir a taxa de 15%'), ('137997', 'Quando o dinheiro cai'), ('13821247', 'Outros pagamentos: jogos no Brasil ficam de fora')]
HTML = f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Snake.ON na Play Store</title>
<meta name="claude:search" content="Passo a passo em português para colocar o jogo Snake.ON na Google Play Store. A pessoa abre um passo de cada vez, copia os textos e as respostas dos formulários com um botão e marca o que já fez, e uma cobrinha anda no alto da página conforme os passos ficam prontos. Tem mensagens prontas de WhatsApp para os amigos que vão testar.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>{CSS}</style>
</head>
<body>
{CAB}
<header class="topo"><div class="w"><h1>Snake.ON na Play Store</h1>
<p>O aplicativo, as imagens e os textos estão prontos. Faltam onze passos, que dependem da sua conta no Google. Conte com umas quatro semanas, porque ele exige 14 dias de teste com amigos.</p>
<p id="conta" aria-live="polite">Marque cada passo feito e a cobra anda.</p></div>
<canvas id="trilha" role="img" aria-label="Cobrinha que anda até a próxima maçã a cada passo feito"></canvas></header>
{CORPO}
<main class="w">
<h2>Arquivos que você vai usar</h2>
<p>Os três estão na nossa conversa. No PC, entre em claude.ai com a sua conta e baixe de lá. Se houver mais de um com o mesmo nome, use o mais novo.</p>
<ul class="arq"><li><b>snakeon.aab</b><span>O aplicativo. Entra no passo 7.</span></li><li><b>Snake.ON-imagens-play-store.zip</b><span>Ícone, banner e fotos. Entra no passo 6.</span></li><li><b>Snake.ON-chave-guardar.zip</b><span>A chave que prova que o aplicativo é seu. Não entra em passo nenhum: guarde em dois lugares seguros e não mande para ninguém.</span></li></ul>
<h2>Os onze passos</h2>
<ol class="passos">{lis}</ol>
<h2>Se o Google recusar alguma coisa</h2>
<p>É comum na primeira vez e não perde nada do que você fez. Mande o print do aviso na nossa conversa que eu corrijo.</p>
<h2>Depois que estiver no ar</h2>
<p>Quando eu mudar o jogo, o aplicativo baixa a versão nova sozinho e usa na próxima vez que abrir. Um arquivo novo para enviar ao Google só é preciso quando mudar o aplicativo em si ou quando ele exigir um Android mais novo. Se isso acontecer, eu preparo.</p>
<p>Existe um jogo famoso chamado Snake.io, e o nome Snake.ON é parecido. O Google ou a dona dele pode pedir para trocar. Se pedirem, o nome na loja muda em minutos e eu troco no jogo.</p>
<h2>Onde eu conferi</h2>
<p>Páginas do Google lidas em 25 e 26 de dezembro de 2026. Os nomes dos menus podem mudar um pouco.</p>
<ul class="src">{''.join(f'<li><a href="{G}{a}?hl=pt-BR" target="_blank" rel="noopener">{b}</a></li>' for a, b in FONTES)}</ul>
</main><footer></footer>
<script>
{{
const $ = (q, e) => (e || document).querySelector(q), $$ = (q, e) => [...(e || document).querySelectorAll(q)], K = 'snakeon-play', N = {len(PASSOS)};
let S = {{ f: [], link: '' }}; try {{ S = Object.assign(S, JSON.parse(localStorage.getItem(K) || '{{}}')); }} catch (e) {{ }}
if (!Array.isArray(S.f)) S.f = []; if (S.v !== 2) {{ S.f = S.f.map(n => n > 7 ? n + 1 : n); S.v = 2; }} // o passo das vendas entrou no lugar 8
const guarda = () => {{ try {{ localStorage.setItem(K, JSON.stringify(S)); }} catch (e) {{ }} }};
// copiar
const texto = id => $('#' + id).textContent;
document.addEventListener('click', async e => {{
  const b = e.target.closest('[data-c]'); if (!b) return; const el = $('#' + b.dataset.c), t0 = 'Copiar'; let ok = true;
  try {{ await navigator.clipboard.writeText(el.textContent); }} catch (x) {{ const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r); try {{ ok = document.execCommand('copy'); }} catch (y) {{ ok = false; }} }}
  b.textContent = ok ? 'Copiado' : 'Selecionado'; clearTimeout(b.t); b.t = setTimeout(() => {{ b.textContent = t0; }}, 1800);
}});
// mensagens do WhatsApp, com o link do teste no lugar
const M2 = texto('m2'), inp = $('#link'); inp.value = S.link || '';
const zap = () => {{ $('#m2').textContent = M2.replace('{{LINK}}', /^https:\\/\\/\\S+$/.test(inp.value.trim()) ? inp.value.trim() : '(cole o link acima)'); for (const a of $$('[data-z]')) a.href = 'https://wa.me/?text=' + encodeURIComponent(texto(a.dataset.z)); }};
inp.addEventListener('input', () => {{ S.link = inp.value.trim(); guarda(); zap(); }}); zap();
// passos
const mostra = () => {{
  for (const li of $$('.passos>li')) {{ const n = +li.dataset.p, ok = S.f.includes(n); li.classList.toggle('feito', ok); $('.num', li).innerHTML = ok ? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-label="Feito"><path d="M4 13l5 5L20 6"/></svg>' : n; $('.ok', li).textContent = ok ? 'Desmarcar' : 'Marcar como feito'; }}
  const q = S.f.length; $('#conta').textContent = q === 0 ? 'Marque cada passo feito e a cobra anda.' : q === N ? 'Tudo feito. Agora é com o Google.' : q === 1 ? '1 passo feito, faltam ' + (N - 1) + '.' : q + ' passos feitos, ' + (N - q === 1 ? 'falta 1.' : 'faltam ' + (N - q) + '.');
}};
const prox = () => {{ for (let i = 1; i <= N; i++) if (!S.f.includes(i)) return i; return 0; }};
for (const b of $$('[data-ok]')) b.addEventListener('click', () => {{
  const n = +b.dataset.ok, tinha = S.f.includes(n); S.f = tinha ? S.f.filter(x => x !== n) : S.f.concat(n).sort((a, c) => a - c); guarda(); mostra(); anda();
  if (!tinha) {{ $('#p' + n).open = false; const p = prox(); if (p) {{ const d = $('#p' + p); d.open = true; $('summary', d).focus({{ preventScroll: true }}); d.scrollIntoView({{ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }}); }} else scrollTo({{ top: 0 }}); }}
}});
mostra(); {{ const p = prox(); if (p) $('#p' + p).open = true; }}
// a cobra: uma maçã por passo
const cv = $('#trilha'), c = cv.getContext('2d'); let pos = S.f.length, raf = 0;
const desenha = () => {{
  const W = cv.clientWidth, H = cv.clientHeight, d = Math.min(3, devicePixelRatio || 1); if (!W) return; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) {{ cv.width = Math.round(W * d); cv.height = Math.round(H * d); }} c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
  const g = W < 620 ? 9 : 14, x0 = g * 3.4, x1 = W - g * 2.6, X = k => x0 + (x1 - x0) * k / N, L = W < 620 ? 17 : 34, A = W < 620 ? 13 : 20, Y = x => H * 0.5 + A * Math.sin(x / L), hx = X(pos);
  for (let k = Math.floor(pos + 0.35) + 1; k <= N; k++) {{ const x = X(k), y = Y(x), r = g * (k === N ? 1.15 : 0.82), ouro = k === N; c.fillStyle = 'rgba(16,48,31,.2)'; c.beginPath(); c.ellipse(x, y + r * 1.05, r * 0.9, r * 0.3, 0, 0, 7); c.fill(); c.fillStyle = ouro ? '#ffc93c' : '#e5322d'; c.strokeStyle = ouro ? '#8a5a00' : '#7a1210'; c.lineWidth = g * 0.2; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.strokeStyle = '#5a3414'; c.lineWidth = g * 0.24; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - r * 0.8); c.lineTo(x + r * 0.25, y - r * 1.45); c.stroke(); c.fillStyle = '#4db33d'; c.beginPath(); c.ellipse(x + r * 0.75, y - r * 1.35, r * 0.5, r * 0.24, -0.4, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(x - r * 0.35, y - r * 0.38, r * 0.26, r * 0.18, -0.7, 0, 7); c.fill(); }}
  const linha = (w, s, dy) => {{ c.lineJoin = c.lineCap = 'round'; c.lineWidth = w; c.strokeStyle = s; c.beginPath(); for (let x = -40; x <= hx; x += 3) c.lineTo(x, Y(x) + dy); c.lineTo(hx, Y(hx) + dy); c.stroke(); }};
  const v = c.createLinearGradient(-20, 0, hx, 0); v.addColorStop(0, '#2f9a45'); v.addColorStop(1, '#86e86e'); linha(g * 2.3, 'rgba(16,48,31,.18)', g * 0.45); linha(g * 2.3, '#17552a', 0); linha(g * 1.78, v, 0); linha(g * 0.42, 'rgba(255,255,255,.38)', -g * 0.34);
  const a = Math.atan2(A / L * Math.cos(hx / L), 1); c.save(); c.translate(hx, Y(hx)); c.rotate(a); c.strokeStyle = '#ef3b36'; c.lineWidth = g * 0.24; c.lineCap = 'round'; c.beginPath(); c.moveTo(g * 1.2, 0); c.lineTo(g * 1.8, 0); c.lineTo(g * 2.15, -g * 0.3); c.moveTo(g * 1.8, 0); c.lineTo(g * 2.15, g * 0.3); c.stroke();
  c.fillStyle = '#86e86e'; c.strokeStyle = '#17552a'; c.lineWidth = g * 0.3; c.beginPath(); c.arc(0, 0, g * 1.32, 0, 7); c.fill(); c.stroke(); for (const s of [-1, 1]) {{ c.fillStyle = '#fff'; c.lineWidth = g * 0.14; c.beginPath(); c.arc(g * 0.36, s * g * 0.55, g * 0.46, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#111'; c.beginPath(); c.arc(g * 0.54, s * g * 0.53, g * 0.23, 0, 7); c.fill(); }} c.restore();
}};
const anda = () => {{ cancelAnimationFrame(raf); const de = pos, ate = S.f.length, t0 = performance.now(); if (matchMedia('(prefers-reduced-motion:reduce)').matches) {{ pos = ate; desenha(); return; }} const q = t => {{ const k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3); pos = de + (ate - de) * e; desenha(); if (k < 1) raf = requestAnimationFrame(q); }}; raf = requestAnimationFrame(q); }};
const ro = new ResizeObserver(desenha); ro.observe(cv); desenha();
}}
</script>
</body>
</html>
'''
open(D + 'guia/index.html', 'w').write(HTML); print(len(HTML), 'letras;', n[0], 'botões de copiar')
