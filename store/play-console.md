# Publicação no Google Play: Dose Certa

Os nomes exatos dos menus e opções do Play Console mudam com frequência. Onde houver dúvida,
vale a pergunta que o painel faz, não o rótulo que está aqui.

## 0. Antes de gerar o build de produção

| # | Item | Como |
|---|---|---|
| 1 | App ID real do AdMob | AdMob > Apps > Dose Certa > *Configurações do app*. Formato `ca-app-pub-XXXXXXXXXXXXXXXX~XXXXXXXXXX`. Adicione ao `eas.json`, no perfil `production`, em `env`: `"ADMOB_ANDROID_APP_ID": "..."` |
| 2 | ID do banner | Já está no `eas.json` (`EXPO_PUBLIC_ADMOB_BANNER_ID`). Confira se é o da unidade de banner do app |
| 3 | Política de privacidade | Precisa de uma URL pública (a página é gerada na próxima etapa) |
| 4 | Países de distribuição | **Só Brasil na versão 1.0** (ver seção 4) |

O `app.config.js` **interrompe o build de produção** se o App ID estiver ausente, for o de teste,
tiver formato inválido ou for de uma conta diferente da do banner. Isso evita publicar um app
que fecha ao abrir.

## 1. Gerar o AAB

```bash
npx eas-cli build --platform android --profile production
```

Ao terminar, baixe o `.aab` pela página do build em expo.dev. O EAS reaproveita o keystore dos
builds de desenvolvimento. Guarde uma cópia: `npx eas-cli credentials`.

## 2. Criar o app no Play Console

1. *Criar app*: nome "Dose Certa: Lembrete Remédio", idioma Português (Brasil), tipo **App**, **Gratuito**.
2. Aceite as declarações. O ID do pacote (`com.estaniss.alarmesaudefamilia`) vem do primeiro AAB e **não muda nunca**.

## 3. Conteúdo do app (todas as seções precisam estar verdes)

- **Política de privacidade:** a URL pública.
- **Anúncios:** *Sim, o app contém anúncios.*
- **Acesso ao app:** todas as funções estão disponíveis sem login.
- **Classificação de conteúdo:** responda o questionário com a verdade: sem violência, sem conteúdo
  sexual, sem jogos de azar, sem interação entre usuários. A categoria costuma ser *Utilitário/Produtividade*;
  se for pedido, o app lida com saúde apenas como lembrete.
- **Público-alvo:** **18 anos ou mais**. Não marque faixas infantis (isso ativaria a política de famílias e
  restringiria os anúncios).
- **Aplicativos de saúde (declaração):** o app é um lembrete de medicação. Não diagnostica, não trata,
  não mede nada e não usa o Health Connect. Responda exatamente isso.
- **Categoria da loja:** *Saúde e fitness*. Evite *Medicina*, que costuma exigir mais comprovações.
- **Segurança dos dados:** seção 3.1 abaixo.
- **Permissão de alarmes exatos:** o app usa `SCHEDULE_EXACT_ALARM` (concedida pelo usuário), não a
  `USE_EXACT_ALARM`. Se o painel cobrar uma declaração, o uso é: *lembrete de medicação que precisa tocar no
  minuto marcado*. O app continua funcionando, com possível atraso, se o usuário negar.

### 3.1 Segurança dos dados

O Dose Certa não envia nada para servidor próprio: os lembretes ficam só no aparelho e **não são
"coletados"**. O que é coletado é o que o **SDK do AdMob** envia por conta própria. A tabela oficial do
Google, que deve ser a referência, está em:
https://developers.google.com/admob/android/privacy/play-data-disclosure

O que essa tabela costuma listar para o SDK de anúncios (confira a versão em vigor antes de responder):

| Tipo de dado | Finalidades |
|---|---|
| Localização aproximada (a partir do IP) | Publicidade; análise; prevenção de fraude |
| Identificadores do dispositivo ou outros (ID de publicidade, ID do conjunto de apps) | Publicidade; análise; prevenção de fraude |
| Interações com o app | Publicidade; análise |
| Registros de falhas e diagnóstico | Análise |

Respostas fixas: dados **compartilhados** com terceiros (Google); coleta **não opcional**; dados
**criptografados em trânsito**. O texto da política de privacidade precisa ser coerente com isso.

## 4. Países

*Teste e lançamento > Países/regiões:* selecione **somente Brasil** na versão 1.0.
O app mostra anúncios, e na UE, no Reino Unido e na Suíça o Google exige um formulário de consentimento
(UMP), que o app ainda não tem. Para ampliar os países depois, implemente o UMP antes.

## 5. Capturas de tela

Mínimo de 2 de celular, JPEG ou PNG de 24 bits (sem transparência), com o lado maior **no máximo
2× o lado menor**. O emulador padrão é 1080×2400 (proporção 2,22:1), **acima do limite**. Troque o tamanho
da tela antes de capturar:

```bash
adb shell wm size 1080x1920
adb exec-out screencap -p > tela-1.png
adb shell wm size reset
```

Telas sugeridas: 1) lista de lembretes; 2) formulário com o seletor de horas aberto; 3) a lista de toques;
4) o alarme tocando na tela de bloqueio. Se o PNG vier com transparência, abra no Paint e salve como JPEG.

## 6. Teste fechado (obrigatório para contas pessoais novas)

Contas **pessoais criadas depois de 13/11/2023** precisam de um teste fechado com **no mínimo 12 testers com
opt-in contínuo por 14 dias** antes de pedir acesso à produção.

1. *Teste e lançamento > Teste fechado > Criar versão* e envie o `.aab`.
2. Crie a lista de testers (e-mails de contas Google) e use **15 a 20 pessoas**: se alguém sair, o contador
   pode reiniciar.
3. Mande o link de opt-in e peça que **instalem e usem de verdade** (criar lembretes, deixar alarmes tocarem).
4. Publique ao menos **uma atualização** durante os 14 dias; isso ajuda na análise.
5. Passado o prazo, *Painel > Candidatar-se ao acesso à produção* e responda o questionário. A análise costuma
   levar alguns dias.
6. Só então crie a versão de produção, com **lançamento gradual** (5% > 20% > 100%).

Depois do lançamento acompanhe *Qualidade > Android vitals* (falhas e ANRs).
