# ZETTI: A ÚLTIMA LIVE

Jogo de terror 3D para navegador, no estilo dos jogos de sobreviver à noite vigiando câmeras. Você é o **zetti**, ao vivo no quarto, da meia-noite às 6h. No PC você acompanha 4 lives (uma é a sua). Fora dele, precisa se virar com o que entrar pela porta.

![Menu](capturas/menu.jpg)

## Jogar

Baixe o [`index.html`](index.html) e abra com dois cliques no Chrome, Edge ou Firefox. É um arquivo só, não precisa instalar nem ter internet.

**Use fone de ouvido.** O som é 3D: dá para saber de que lado vem cada passo, e isso decide a partida.

Para jogar por um link, ative o GitHub Pages em *Settings → Pages → Deploy from a branch → main / root*.

## Controles

| Tecla | O que faz |
|---|---|
| Mouse | olhar em volta; no PC, mexe o cursor |
| Botão direito ou Q | entrar e sair do PC |
| 1 a 4 | abrir uma live no PC |
| Clique ou F (segurar) | lanterna |
| Espaço (segurar) | fechar os olhos |
| E | abrir ou fechar a porta, ou usar o PC, olhando para eles |
| A / D | girar a cadeira |
| Esc | pausar |

No celular aparecem botões na tela.

## Os bichos

Nenhum deles fala. Cada um se entrega pelos próprios barulhos.

| Bicho | Como ouvir | O que fazer |
|---|---|---|
| **O Entregador** | moto parando na rua, porta rangendo, botas pesadas, respiração no capacete | fechar a porta antes de ele chegar e só abrir quando os passos forem embora |
| **O Lurker** | unhas correndo no chão, respiração molhada, dentes batendo | achar onde ele se escondeu e segurar a lanterna na cara dele |
| **A Moderadora** | cantarolar de boca fechada, vestido arrastando, unhas na parede, sininho | fechar os olhos até o canto parar |
| **O Lag** | plástico estalando, o som inteiro travando | não olhar e não mexer em nada: nem mouse, nem teclado |

Eles também aparecem nas outras lives, o chat comenta, e às vezes chega uma donate estranha.

A bateria do PC gasta enquanto você usa o PC, a lanterna e a porta fechada. Fora do PC ela recarrega. Abaixo de 20% a luz da casa pisca e o PC avisa **"a luz da casa vai cair"**. Em 0%, **a energia da casa caiu**.

Mas não demore: longe do PC a live esvazia. Se todo mundo sair, só um continua assistindo.

São 6 noites, mais uma noite personalizada. Em *Opções* dá para reduzir os flashes, mudar a qualidade gráfica, ligar legendas e mostrar o FPS.

![PC com as 4 lives](capturas/pc.jpg)

## Por dentro

- Gráficos em WebGL com [three.js](https://threejs.org). Luz e sombras do cenário são calculadas antes e gravadas, por isso o jogo é leve. Se o PC não der conta, a resolução baixa sozinha para manter os 60 fps.
- Modelos, texturas, sons e músicas são originais, feitos por código neste repositório. Só a voz que lê as donates comuns foi gerada no ElevenLabs.

```
npm install
npm run dev        # http://localhost:5180
npm test           # regras do jogo e pacote de sons
npm run test:jogo  # joga num Chrome de verdade (com o "npm run dev" ligado)
npm run build      # monta o index.html
npm run tudo       # refaz modelos, luz, sons e o jogo (demora; precisa do ffmpeg)
```

| Pasta | Conteúdo |
|---|---|
| `src/` | o jogo |
| `ferramentas/` | geradores de modelos, luz, sons e do arquivo final |
| `dados/` | o que os geradores produzem |
| `testes/` | testes automáticos e medição de FPS |

## Avisos

Jogo de fã, feito para o streamer zetti, sem ligação com a Twitch nem com outros jogos. Os nomes e as mensagens do chat são inventados. Tem sustos, sons altos e luzes piscando.
