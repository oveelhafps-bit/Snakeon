# textos da página na loja, com a conferência dos limites do Google
import json
T = {}
T['titulo'] = 'Snake.ON: Jogo da Cobrinha'
T['curta'] = 'Cobrinha 360° com turbo, doze modos e partidas online com os amigos.'
T['longa'] = '''Snake.ON é o jogo da cobrinha com movimento para todo lado. Coma as frutas, cresça e faça as outras cobras baterem em você. Quem bate, sai. O que sobra da cobra fica no chão para quem chegar primeiro.

DOZE MODOS
• Livre 360°: um mapa grande com cobras robôs, lagos, pedras e um chefão que aparece de vez em quando
• Fugitivo: todas as cobras atrás de você. Aguente até o relógio zerar, escape pelos portais e use três poderes na hora certa
• Zona que fecha: dezesseis cobras num mapa que vai fechando. A última viva vence
• Caça ao tesouro: chegue ao baú antes das outras
• Clássico: quatro direções, como nos celulares antigos
• Duelo: duas pessoas no mesmo celular, um joystick para cada
• Labirinto, Arena, Sem bordas, Contra o tempo, Zen e Online

ONLINE COM OS AMIGOS
Crie uma sala, mande o código e joguem no mesmo mapa, cada um no seu aparelho. Cabem até oito pessoas, com partida livre, por tempo, em times ou com a zona que fecha. Quem ainda não instalou pode entrar pelo navegador.

DO SEU JEITO
• Em pé ou deitado
• Joystick, deslize, setas ou a cobra seguindo o seu dedo
• Joystick no lugar e do tamanho que você quiser
• Marcas além da cor para quem é daltônico
• Modo economia para celulares mais simples

A SUA COBRA
Ganhe moedas jogando para liberar skins comuns e cenários, cumpra desafios para ganhar skins e rastros exclusivos ou crie a sua própria cobra escolhendo as cores. As skins raras, épicas e lendárias e nove rastros são pagos e opcionais. Tudo é só visual: nenhum item deixa a cobra mais forte.

Sem anúncios e sem cadastro. Funciona sem internet, menos as partidas online.

Desenvolvido por oveelhagod.'''
T['novidades'] = 'Primeira versão do Snake.ON para Android: doze modos, partidas online com os amigos e jogo sem internet.'
LIM = {'titulo': 30, 'curta': 80, 'longa': 4000, 'novidades': 500}
if __name__ == '__main__':
    for k, v in T.items(): print(f'{k:10s} {len(v):5d} de {LIM[k]}', 'OK' if len(v) <= LIM[k] else 'PASSOU')
    json.dump(T, open('/home/claude/play/loja/textos.json', 'w'), ensure_ascii=False, indent=1)
