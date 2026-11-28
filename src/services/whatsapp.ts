import { CONFIG } from "../core/config";
import type { QuoteState } from "../types/app";

export const QUOTE_SERVICE_LABELS: Record<string, string> = {
  video: "Audiovisual",
  design: "Design & Direção Criativa",
  ia: "Creative Technology"
};

export const QUOTE_FORMATS: Record<string, readonly string[]> = {
  default: ["Reels / Shorts", "Vídeo Comercial 16:9", "Identidade Visual", "Criação de Site / Landing Page", "Vídeo ou Visual com IA"],
  video: ["Reels / Shorts", "Vídeo Comercial 16:9", "Motion Design", "Branded Content", "VSL / Institucional"],
  design: ["Identidade Visual", "Direção de Arte", "Composição Editorial", "Campanha / Social Media"],
  ia: ["Criação de Site / Landing Page", "Vídeo com IA", "Renders & Visuais com IA", "Automação / Ferramenta Digital"]
};

export function buildWhatsAppUrl(message: string = CONFIG.WHATSAPP_MESSAGE): string {
  const cleanPhone = CONFIG.WHATSAPP_NUMBER.replace(/\D/g, "");
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function buildQuoteMessage(answers: QuoteState): string {
  const lines: string[] = [];

  if (answers.projectTitle) {
    lines.push(`• Projeto de referência: ${answers.projectTitle}`);
  }
  if (answers.projectUrl) {
    lines.push(`• Link do projeto: ${answers.projectUrl}`);
  }

  if (answers.service) {
    lines.push(`• Área: ${QUOTE_SERVICE_LABELS[answers.service] || answers.service}`);
  }

  const formats = Array.isArray(answers.format)
    ? answers.format.filter(Boolean)
    : answers.format
      ? [answers.format]
      : [];

  if (formats.length > 0) {
    lines.push(`• Formato: ${formats.join(", ")}`);
  }
  if (answers.volume) {
    lines.push(`• Quantidade/recorrência: ${answers.volume}`);
  }
  if (answers.deadline) {
    lines.push(`• Prazo: ${answers.deadline}`);
  }

  const cleanNotes = String(answers.notes || "").replace(/\s+/g, " ").trim();
  if (cleanNotes) {
    lines.push(`• Detalhes: ${cleanNotes}`);
  }

  if (lines.length === 0) return CONFIG.WHATSAPP_MESSAGE;

  const header = answers.projectTitle
    ? `Olá Alan! Vi o projeto "${answers.projectTitle}" no seu portfólio e gostaria de um orçamento para um trabalho semelhante:`
    : `Olá Alan! Vi seu portfólio e gostaria de um orçamento:`;

  return `${header}\n${lines.join("\n")}`;
}
