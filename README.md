# Snake.ON para Android

Projeto do aplicativo Android do Snake.ON, desenvolvido por oveelhagod. O jogo em si fica no ramo `main`; aqui está só o que o transforma em aplicativo da Play Store.

- Pacote: `com.oveelhagod.snakeon` (não pode mudar depois do primeiro envio ao Google Play)
- `app/src/main/assets/jogo.html` é uma cópia do `app.html` do ramo `main`. O aplicativo abre essa cópia sem internet e, com internet, busca a versão nova do site e usa na próxima abertura
- `loja/` tem os textos, as imagens da loja e o passo a passo

## Gerar o arquivo de envio

1. Copie o `app.html` mais novo para `app/src/main/assets/jogo.html`
2. Aumente `versionCode` e `versionName` em `app/build.gradle`
3. Aponte `SNAKEON_CHAVE` para um arquivo com `arquivo=`, `senha=` e `nome=` da chave de envio
4. Rode `gradle bundleRelease` (JDK 21, Gradle 8.14, Android SDK 36)

A chave de envio e a senha não ficam aqui e nunca devem ser colocadas neste repositório.
