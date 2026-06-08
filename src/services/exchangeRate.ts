const AWESOME_API = "https://economia.awesomeapi.com.br/last/USD-BRL";

export async function fetchUsdBrlRate(): Promise<number> {
  try {
    const res = await fetch(AWESOME_API);
    if (!res.ok) throw new Error("API unavailable");
    const data = await res.json();
    return parseFloat(data.USDBRL.bid);
  } catch {
    // fallback: busca configuração do sistema
    return 0; // caller must handle 0 by reading system_settings
  }
}
