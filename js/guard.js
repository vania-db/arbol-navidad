// Anti-framing (GitHub Pages no permite cabeceras HTTP, ni frame-ancestors en <meta>)
if (window.top !== window.self) document.documentElement.remove();
