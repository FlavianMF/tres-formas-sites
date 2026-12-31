# Página de links

Onde os pais baixam os livrinhos. As decisões estão no repositório
`tres-formas`, em `docs/especificacao-fase-gratuita.md`, seções 4, 5 e 8.

| Arquivo | O que é |
|---|---|
| `desenhos.json` | Os livrinhos, na ordem da página, e o vídeo de cada um |
| `modelo.html`, `publico/pagina.css`, `publico/pagina.js` | A página |
| `src/worker.js` | O contador (`/conta`) e os endereços dos QR codes (`/v/gato`) |
| `publico/` | O que vai ao ar; `gerar.cjs` monta |

- **Preparar:** `npm install`
- **Gerar:** `npm run gerar`, com o repositório `tres-formas` clonado ao lado deste. Só o texto ou um vídeo mudou: `node gerar.cjs --rapido`.
- **Testar:** `npm run teste`. Usa um banco descartável na própria máquina.
- **Publicar:** a Cloudflare publica o que entra na `main`. Só enviar para lá com o ok do Flavian.

## Regras

- `/v/ID` está impresso no papel. O `id` de um desenho nunca muda nem sai da lista.
- Vídeo publicado: preencher `video` em `desenhos.json`, gerar com `--rapido` e enviar.
- Livrinho novo entra no começo da lista.
- Perfis: `/?de=instagram`, `/?de=tiktok` e `/?de=youtube`. Para testar: `/?de=teste`, que fica fora da leitura.

## Leitura da contagem

```
npx wrangler d1 execute contagem --remote --command "SELECT dia, tipo, livrinho, rede, total FROM contagem WHERE rede <> 'teste' ORDER BY dia"
```

## Ligação com a Cloudflare

| Campo | Valor |
|---|---|
| Nome do Worker | `livrinhos` (o mesmo de `wrangler.jsonc`) |
| Branch de produção | `main`, com as outras desligadas |
| Pasta raiz | `livrinhos` |
| Comando de build | vazio |
| Comando de deploy | `npx wrangler deploy` |

Repositório ligado ao Worker em 2026-12-31. Cada envio à `main` publica.

O banco `contagem` e a tabela já existem na conta do canal. Migração nova:
`npx wrangler d1 migrations apply contagem --remote`.

`npx wrangler deploy` não funciona na sessão da nuvem do Claude: o proxy troca a
senha temporária do envio de arquivos pela chave salva, e a Cloudflare responde 401.
