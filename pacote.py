# junta os arquivos de entrega: imagens da loja e chave. python3 pacote.py
import json, os, zipfile, sys
D = '/home/claude/play/'; O = D + 'saida/'; T = json.load(open(D + 'loja/textos.json')); L = D + 'loja/'
txt = f'''SNAKE.ON NA PLAY STORE

NOME DO APP
{T['titulo']}

DESCRIÇÃO CURTA
{T['curta']}

DESCRIÇÃO COMPLETA
{T['longa']}

NOTAS DA VERSÃO
{T['novidades']}

POLÍTICA DE PRIVACIDADE
https://oveelhafps-bit.github.io/Snakeon/privacidade/

SITE
https://oveelhafps-bit.github.io/Snakeon/

IMAGENS
icone-512.png: ícone do app
imagem-de-destaque.png: imagem de destaque
celular: as 8 fotos de celular, na ordem dos números
tablet7: as 4 fotos de tablet de 7 polegadas
tablet10: as 4 fotos de tablet de 10 polegadas
'''
z = O + 'Snake.ON-imagens-play-store.zip'
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
    f.writestr('textos.txt', txt.replace('\n', '\r\n').encode('utf-8-sig')); f.write(L + 'icone-512.png', 'icone-512.png'); f.write(L + 'imagem-de-destaque.png', 'imagem-de-destaque.png')
    for p in ('celular', 'tablet7', 'tablet10'):
        for n in sorted(os.listdir(L + p)): f.write(f'{L}{p}/{n}', f'{p}/{n}')
print(z, os.path.getsize(z), len(zipfile.ZipFile(z).namelist()), 'arquivos')
C = dict(l.strip().split('=', 1) for l in open(D + 'chave/chave.properties') if '=' in l)
leia = f'''CHAVE DE ENVIO DO SNAKE.ON

Guarde este arquivo em dois lugares seguros, por exemplo no Google Drive da sua conta e num pendrive.
Não mande para outras pessoas e não coloque no GitHub.

PARA QUE SERVE
Todo arquivo novo do aplicativo enviado ao Google Play tem de ser assinado com esta chave.
É assim que o Google sabe que quem mandou foi você.

Arquivo: snakeon-chave-de-envio.jks
Nome da chave: {C['nome']}
Senha: {C['senha']}

SE PERDER
No Play Console, em Integridade do app, dá para pedir a troca da chave de envio.
Demora alguns dias, e o jogo continua no ar enquanto isso.
'''
z = O + 'Snake.ON-chave-guardar.zip'
with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as f:
    f.writestr('LEIA PRIMEIRO.txt', leia.replace('\n', '\r\n').encode('utf-8-sig')); f.write(C['arquivo'], 'snakeon-chave-de-envio.jks')
os.chmod(z, 0o600); print(z, os.path.getsize(z), zipfile.ZipFile(z).namelist())
