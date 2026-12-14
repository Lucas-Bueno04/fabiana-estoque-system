import { describe, it, expect } from "vitest";
import { parseAccessKey, parseDanfeText, parseInvoiceFileName } from "@/lib/invoiceAutoFill";

// Chave de acesso válida de 44 dígitos:
// UF(2)=35 AAMM(4)=2612 CNPJ(14)=12345678000199 MOD(2)=55 SERIE(3)=002 NNF(9)=000004567 TP(1)=1 COD(8)=12345678 DV(1)=9
const SAMPLE_KEY = "35261212345678000199550020000045671123456789";

describe("parseAccessKey", () => {
  it("decodes series and invoice number from 44-digit NF-e access key", () => {
    const formatted = SAMPLE_KEY.replace(/(.{4})/g, "$1 ").trim();
    expect(parseAccessKey(formatted)).toEqual({
      access_key: SAMPLE_KEY,
      series: "002",
      invoice_number: "004567",
    });
  });

  it("returns null for keys without 44 digits or non-NFe model", () => {
    expect(parseAccessKey("12345")).toBeNull();
    // Código de 44 dígitos que não é modelo 55/65 (ex: NFS-e)
    expect(parseAccessKey("35503082240582300000140000000000016261203810")).toBeNull();
  });
});

describe("parseInvoiceFileName", () => {
  it("extracts access key, series and invoice number from filename", () => {
    const res = parseInvoiceFileName(`NFe_${SAMPLE_KEY}.pdf`);
    expect(res.access_key).toBe(SAMPLE_KEY);
    expect(res.series).toBe("002");
    expect(res.invoice_number).toBe("004567");
  });

  it("extracts invoice number from '1488 - NF 16.pdf'", () => {
    const res = parseInvoiceFileName("1488 - NF 16.pdf");
    expect(res.invoice_number).toBe("000016");
  });

  it("extracts invoice number and date from standard filenames", () => {
    const res = parseInvoiceFileName("NF_000123_2026-12-14.png");
    expect(res.invoice_number).toBe("000123");
    expect(res.issue_date).toBe("2026-12-14");
  });
});

describe("parseDanfeText", () => {
  it("extracts metadata from DANFE PDF text", () => {
    const text = `
      DANFE DOCUMENTO AUXILIAR DA NOTA FISCAL ELETRÔNICA
      CHAVE DE ACESSO ${SAMPLE_KEY.replace(/(.{4})/g, "$1 ").trim()}
      DESTINATÁRIO / REMETENTE
      NOME / RAZÃO SOCIAL OURIVESARIA PAULISTA LTDA CNPJ 12.345.678/0001-99
      DATA DA EMISSÃO 14/12/2026
      CÁLCULO DO IMPOSTO
      VALOR TOTAL DA NOTA 12.980,50
    `;
    const parsed = parseDanfeText(text);
    expect(parsed.access_key).toBe(SAMPLE_KEY);
    expect(parsed.series).toBe("002");
    expect(parsed.invoice_number).toBe("004567");
    expect(parsed.issue_date).toBe("2026-12-14");
    expect(parsed.amount).toBe(12980.5);
    expect(parsed.client_name).toBe("OURIVESARIA PAULISTA LTDA");
    expect(parsed.status).toBe("authorized");
  });

  it("extracts metadata from DANFSe v2.0 (NFS-e) and ignores street numbers", () => {
    const text = `
      DANFSe v2.0 Documento Auxiliar da NFS-e Município São Paulo - SP
      NÚMERO DA NFS-e 16
      SÉRIE DA DPS 1
      DATA E HORA DA EMISSÃO DA NFS-e 02/12/2026 10:24:00
      PRESTADOR - FORNECEDOR
      ENDEREÇO RUA EXEMPLO Nº 12741 SÃO PAULO
      TOMADOR - ADQUIRENTE
      Nome / Nome Empresarial FAME JOIAS LTDA CNPJ 12.345.678/0001-90
      VALOR TOTAL DA NFS-e
      VALOR DA OPERAÇÃO - SERVIÇO R$ 11.600,00
      VALOR LÍQUIDO DA NFS-e R$ 11.600,00
    `;
    const parsed = parseDanfeText(text);
    expect(parsed.invoice_number).toBe("000016");
    expect(parsed.series).toBe("001");
    expect(parsed.issue_date).toBe("2026-12-02");
    expect(parsed.amount).toBe(11600);
    expect(parsed.client_name).toBe("FAME JOIAS LTDA");
  });
});
