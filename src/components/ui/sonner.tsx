import type { ComponentProps } from "react";
import { Toaster as Sonner } from "sonner";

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
