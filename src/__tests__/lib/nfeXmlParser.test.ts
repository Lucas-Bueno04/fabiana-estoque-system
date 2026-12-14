import { describe, it, expect } from "vitest";
import { parseNfeXml } from "@/lib/nfeXmlParser";

const SAMPLE_NFE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc xmlns="http://www.portalfiscal.inf.br/nfe" versao="4.00">
  <NFe>
    <infNFe Id="NFe35261234567890123456789012345678901234567890" versao="4.00">
      <ide>
        <serie>001</serie>
        <nNF>000123</nNF>
        <dhEmi>2026-12-14T10:24:00-03:00</dhEmi>
      </ide>
      <dest>
        <xNome>Ourivesaria Paulista</xNome>
      </dest>
      <total>
        <ICMSTot>
          <vNF>12519.00</vNF>
        </ICMSTot>
      </total>
    </infNFe>
  </NFe>
  <protNFe>
    <infProt>
      <chNFe>35261234567890123456789012345678901234567890</chNFe>
      <cStat>100</cStat>
    </infProt>
  </protNFe>
</nfeProc>`;

describe("parseNfeXml", () => {
  it("extracts NF-e metadata from valid XML", () => {
    const parsed = parseNfeXml(SAMPLE_NFE_XML);
    expect(parsed).toEqual({
      invoice_number: "000123",
      series: "001",
      access_key: "35261234567890123456789012345678901234567890",
      issue_date: "2026-12-14",
      client_name: "Ourivesaria Paulista",
      amount: 12519,
      status: "authorized",
    });
  });

  it("maps cancelled cStat to cancelled status", () => {
    const cancelledXml = SAMPLE_NFE_XML.replace("<cStat>100</cStat>", "<cStat>101</cStat>");
    const parsed = parseNfeXml(cancelledXml);
    expect(parsed?.status).toBe("cancelled");
  });

  it("returns null for non-XML or invalid content", () => {
    expect(parseNfeXml("")).toBeNull();
    expect(parseNfeXml("plain text")).toBeNull();
    expect(parseNfeXml("<root><foo>bar</foo></root>")).toBeNull();
  });
});
