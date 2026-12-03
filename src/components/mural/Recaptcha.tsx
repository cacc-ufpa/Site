import { useEffect, useRef, useState, type Dispatch } from "react";
import { SITE_RECAPTCHA_KEY } from "astro:env/client";

interface Grecaptcha {
  render(
    container: HTMLElement,
    parameters: {
      sitekey: string;
      theme: "dark";
      size: "normal" | "compact";
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ): number;
}

declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
    onRecaptchaLoad?: () => void;
  }
}

const ONLOAD_CALLBACK = "onRecaptchaLoad";

let loading: Promise<Grecaptcha> | undefined;

/**
 * Carrega o script do Google só quando o diálogo de envio abre, e não em toda visita à página inicial, onde ele fica:
 * assim a página não paga pelo script e os cookies do Google ficam restritos a quem envia.
 */
function loadRecaptcha(): Promise<Grecaptcha> {
  loading ??= new Promise((resolve, reject) => {
    window[ONLOAD_CALLBACK] = () => resolve(window.grecaptcha!);
    const script = document.createElement("script");
    script.src = `https://www.google.com/recaptcha/api.js?render=explicit&onload=${ONLOAD_CALLBACK}&hl=pt-BR`;
    script.async = true;
    script.onerror = () => {
      loading = undefined;
      script.remove();
      reject(new Error("O script do reCAPTCHA não carregou"));
    };
    document.head.append(script);
  });
  return loading;
}

/**
 * A caixa "Não sou um robô" do reCAPTCHA v2. Informa o token quando a pessoa passa na verificação e `null` quando ele
 * expira ou o widget sai da tela, já que o Netlify Forms descarta o envio sem um token válido e só o widget sabe quando
 * o token expira. Cada token vale para um envio só: para pedir outro, monte o componente de novo (com outra `key`).
 */
export function Recaptcha({
  onTokenChange,
}: {
  /** Precisa ser estável, como o `set` de um `useState`, ou o widget é recriado a cada renderização. */
  onTokenChange: Dispatch<string | null>;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let mounted = true;
    loadRecaptcha().then(
      (grecaptcha) => {
        if (!mounted || !container.current) return;
        grecaptcha.render(container.current, {
          sitekey: SITE_RECAPTCHA_KEY,
          theme: "dark",
          // A caixa normal tem 304 px e não cabe no diálogo nas telas mais estreitas.
          size: window.matchMedia("(max-width: 383px)").matches
            ? "compact"
            : "normal",
          callback: onTokenChange,
          "expired-callback": () => onTokenChange(null),
          "error-callback": () => onTokenChange(null),
        });
      },
      () => {
        if (mounted) setFailed(true);
      },
    );
    return () => {
      mounted = false;
      onTokenChange(null);
    };
  }, [onTokenChange]);

  if (failed)
    return (
      <p role="alert" className="text-sm text-muted">
        A verificação anti-robô não carregou. Confira a conexão ou desative o
        bloqueador de anúncios nesta página e recarregue.
      </p>
    );
  return <div ref={container} className="min-h-19.5" />;
}
