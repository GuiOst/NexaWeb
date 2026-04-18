import { z } from "zod";

export const authSchema = z.object({
  fullName: z.string().trim().min(2, "Informe seu nome completo."),
  email: z.string().trim().email("Digite um e-mail valido."),
  password: z
    .string()
    .min(8, "A senha deve ter ao menos 8 caracteres.")
    .regex(/[A-Z]/, "Inclua ao menos uma letra maiuscula.")
    .regex(/[0-9]/, "Inclua ao menos um numero."),
});

export const loginSchema = authSchema.pick({
  email: true,
  password: true,
});
