import { useId, useState, type ComponentProps, type SubmitEvent } from "react";
import { CircleAlert, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Recaptcha } from "@/components/mural/Recaptcha";
import { cn } from "@/lib/utils";
import type { Rect } from "@/lib/mural-geometry";
import {
  MAX_NAME_LENGTH,
  invalidFields,
  submitContribution,
  type SubmissionField,
} from "@/lib/mural-submission";

/** Um campo de texto que fica vermelho, com um ícone de alerta à direita, quando `invalid`. */
function Field({
  invalid,
  className,
  ...props
}: ComponentProps<typeof Input> & { invalid: boolean }) {
  return (
    <span className="relative">
      <Input
        aria-invalid={invalid}
        className={cn(invalid && "pr-9", className)}
        {...props}
      />
      {invalid && (
        <CircleAlert
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-destructive"
        />
      )}
    </span>
  );
}

/** Pergunta quem está deixando a contribuição e a envia, com o seu lugar, para moderação. */
export function MuralSubmitDialog({
  open,
  onOpenChange,
  png,
  rect,
  onSent,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  png: Blob;
  rect: Rect;
  onSent: (result: "sent" | "simulated") => void;
}) {
  const id = useId();
  const [name, setName] = useState("");
  const [turma, setTurma] = useState("");
  const [consent, setConsent] = useState(false);
  const [invalid, setInvalid] = useState<SubmissionField[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  // Trocar a `key` monta um widget novo: o token já foi gasto na tentativa que falhou.
  const [attempt, setAttempt] = useState(0);

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const fields = invalidFields({ name, turma });
    setInvalid(fields);
    setError(null);
    if (fields.length > 0 || !recaptchaToken) return;
    setSending(true);
    try {
      onSent(
        await submitContribution({ name, turma, rect, png, recaptchaToken }),
      );
    } catch {
      setError("Não deu para enviar agora. Tente de novo em alguns minutos.");
      setRecaptchaToken(null);
      setAttempt((n) => n + 1);
    } finally {
      setSending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogTitle className="display text-display-sm">
          Enviar para o mural
        </DialogTitle>
        <DialogDescription className="text-sm text-paper/70">
          O CACC revisa cada contribuição antes de publicá-la.
        </DialogDescription>
        <form
          onSubmit={(event) => void submit(event)}
          className="mt-2 flex flex-col gap-4"
        >
          <label className="flex flex-col gap-2 text-xs text-paper/60 uppercase">
            Nome
            <Field
              invalid={invalid.includes("name")}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setInvalid((fields) => fields.filter((f) => f !== "name"));
              }}
              maxLength={MAX_NAME_LENGTH}
              autoComplete="name"
            />
          </label>
          <label className="flex flex-col gap-2 text-xs text-paper/60 uppercase">
            Ano em que entrou no curso
            <Field
              invalid={invalid.includes("turma")}
              value={turma}
              onChange={(event) => {
                setTurma(event.target.value.replace(/\D/g, "").slice(0, 4));
                setInvalid((fields) => fields.filter((f) => f !== "turma"));
              }}
              inputMode="numeric"
            />
          </label>
          <label
            htmlFor={`${id}-consent`}
            className="flex cursor-pointer items-start gap-3 text-sm"
          >
            <Checkbox
              id={`${id}-consent`}
              checked={consent}
              onCheckedChange={setConsent}
              className="mt-0.5"
            />
            Autorizo que meu nome, minha turma e minha contribuição fiquem
            públicos no site do CACC.
          </label>
          <Recaptcha key={attempt} onTokenChange={setRecaptchaToken} />
          {error && (
            <p role="alert" className="text-sm text-muted">
              {error}
            </p>
          )}
          <Button
            type="submit"
            size="cta"
            className="w-fit self-end"
            disabled={!consent || !recaptchaToken || sending}
          >
            {sending ? "Enviando…" : "Enviar"} <Send />
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
