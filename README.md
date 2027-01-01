# MIGUELBRICE | Business & Full Stack

Site estático multilingüe com temática 3D astronômica, tecnológica e inteligência equitativa e qualitativa, com alternância entre modo escuro e modo claro.

## Redirecionamento automático de `miguelbrice.github.io`

O GitHub Pages serve `https://miguelbrice.github.io` a partir do repositório separado `miguelbrice/miguelbrice.github.io`, enquanto este projeto está em `miguelbrice/e-dealer`.

Para que acessar **`https://miguelbrice.github.io`** sempre redirecione automaticamente para **`https://miguelbrice.github.io/e-dealer/index.html`**, crie um arquivo `index.html` na raiz do repositório `miguelbrice/miguelbrice.github.io` com:

```html
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>MIGUELBRICE</title>
    <meta http-equiv="refresh" content="0; url=https://miguelbrice.github.io/e-dealer/index.html">
    <link rel="canonical" href="https://miguelbrice.github.io/e-dealer/index.html">
    <script>
        window.location.replace("https://miguelbrice.github.io/e-dealer/index.html");
    </script>
</head>
<body>
    <p>Redirecionando para <a href="https://miguelbrice.github.io/e-dealer/index.html">MIGUELBRICE</a>…</p>
</body>
</html>
```

Neste repositório (`e-dealer`), o arquivo `404.html` redireciona automaticamente qualquer rota inexistente para `index.html`, e o servidor Express (`server.js`) redireciona `/e-dealer`, `/e-dealer/` e `/e-dealer/index.html` para `/`.

## Protótipos de projetos (`contact.html#prototipos`)

- **Já apresentados**: Adsversity, LiderazgoEspiritual.ve, VizinhoNews, Segmoner
- **Adicionados**: Art Dona Daysi (`https://artdonadaysi.vercel.app/`), Gdapp - Smart Management (`https://info-gdapp.vercel.app/`), EstruturaTB (`https://estruturatb.vercel.app/`)

## Executar localmente

```bash
npm install
npm run dev
```

Acesse `http://localhost:3000`.
