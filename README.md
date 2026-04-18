# NexaWeb

Aplicacao web feita com React, Tailwind CSS e Supabase para venda de fotos com autenticacao segura, galeria responsiva, carrinho, area protegida e controle de acesso por compra.

## Stack

- React + Vite
- Tailwind CSS
- Supabase Auth
- Supabase PostgreSQL
- Supabase Storage

## Instalar

```bash
npm install
npm run dev
```

## Variaveis de ambiente

Crie um arquivo `.env` com base em [`.env.example`](/C:/HandGesture/HandGesture/.env.example):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
VITE_PUBLIC_PREVIEW_BUCKET=photo-previews
VITE_PRIVATE_ORIGINAL_BUCKET=photo-originals
```

## Configuracao do Supabase

1. Crie um projeto no Supabase.
2. Em `SQL Editor`, execute [schema.sql](/C:/HandGesture/HandGesture/supabase/schema.sql).
3. Em `Authentication > Providers`, mantenha o provider de e-mail habilitado.
4. Crie um usuario normalmente pelo site e depois promova esse usuario para admin com:

```sql
update public.profiles
set is_admin = true
where email = 'seu-email@exemplo.com';
```

5. Em `Storage`, confirme a criacao dos buckets `photo-previews` e `photo-originals`.
6. Envie os previews para `photo-previews` com estes nomes:
   `golden-portrait-preview.jpg`, `urban-motion-preview.jpg`, `soft-horizon-preview.jpg`.
7. Envie os arquivos originais para `photo-originals` com estes nomes:
   `golden-portrait.jpg`, `urban-motion.jpg`, `soft-horizon.jpg`.

## Seguranca

- Login, registro e logout usam Supabase Auth.
- A rota `/minha-area` so abre para usuarios autenticados.
- `photos` suporta tres niveis: publica, somente logados e restrita para usuarios selecionados.
- `purchases` so pode ser criada e lida pelo proprio usuario.
- `photo_access_grants` controla quem pode ver fotos restritas.
- O bucket `photo-previews` agora e privado e so libera previews permitidos por RLS.
- O bucket `photo-originals` e privado e depende de compra registrada ou permissao administrativa.
- O frontend valida cadastro e login com Zod.
- O banco valida integridade com `check constraints`, `foreign keys` e `unique (user_id, photo_id)`.

## Estrutura

- `src/components`: layout, navbar, cards, modal e protecao de rota.
- `src/components/AdminPhotoManager.tsx`: painel de postagem para administradores.
- `src/pages`: inicio, galeria, planos, sobre, contato, login e dashboard.
- `src/hooks`: leitura de fotos e compras.
- `src/lib`: client do Supabase, validacoes e utilitarios.
- `src/providers`: sessao e autenticacao.
- `supabase/schema.sql`: tabelas, buckets e politicas RLS.

## Fluxo de compra

1. O usuario escolhe um plano na pagina `Planos`.
2. A NexaWeb envia esse usuario para a galeria em modo de selecao.
3. Ele marca 1 foto ou 10 fotos, dependendo do plano escolhido.
4. A selecao vai para o carrinho.
5. No checkout, o pedido e registrado em `orders` e `order_photos` quando a migracao nova estiver aplicada.
6. A area do usuario exibe apenas o que pertence a ele e libera download por signed URL no bucket privado.

## Postagem admin

- O admin entra em `/minha-area` e usa o bloco `Postar nova foto`.
- Ele envia preview e original, escolhe a visibilidade e publica.
- Se a foto for `Usuarios especificos`, a busca permite selecionar exatamente quem podera ve-la na galeria.

## Observacoes

- O arquivo [python.py](/C:/HandGesture/HandGesture/python.py) foi preservado e nao interfere no frontend.
- O projeto nao inclui gateway de pagamento real; a compra registra a liberacao da foto para demonstracao funcional do fluxo.
