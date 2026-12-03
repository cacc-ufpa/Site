import type { ComponentProps } from "react";
import { Toaster as Sonner } from "sonner";
// O sonner também insere este CSS num <style> ao carregar o módulo, mas o ClientRouter o remove ao trocar o <head> na
// navegação, e o módulo já em cache não o insere de novo. Importado aqui, ele vai para o <head> da página.
import "sonner/dist/styles.css";

export function Toaster(props: ComponentProps<typeof Sonner>) {
  return (
    <Sonner
      theme="dark"
      toastOptions={{
        // Inline, porque a folha de estilos do próprio sonner tem precedência sobre as classes utilitárias nessas
        // propriedades.
        style: {
          borderRadius: 0,
          background: "var(--color-ink)",
          color: "var(--color-paper)",
          borderColor: "var(--color-border)",
          // Ícone na linha do título, não centralizado em relação à mensagem inteira.
          alignItems: "flex-start",
        },
        classNames: {
          description: "text-paper/70!",
          // Centraliza o ícone de 16px na primeira linha do título em vez de na borda superior dele.
          icon: "mt-0.5",
        },
      }}
      {...props}
    />
  );
}
