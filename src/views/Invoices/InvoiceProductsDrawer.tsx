import React, { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  Link2,
  X,
  FileText,
  ArrowDown,
  ArrowUp,
  Search,
  Package,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { useProducts, useProductCategories } from "@/hooks/useProducts";
import { useSyncInvoiceProducts } from "@/hooks/useInvoices";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Input } from "@/components/ui/Input";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Invoice, Product } from "@/types/database";

const PAGE_SIZE = 20;

interface Props {
  invoice: Invoice;
  onClose: () => void;
}

interface ProductLinkRowProps {
  product: Product;
  isLinked: boolean;
  quantity: number;
  onToggle: (productId: string) => void;
  onQuantityChange: (productId: string, raw: string) => void;
}

const ProductLinkRow = React.memo(function ProductLinkRow({
  product,
  isLinked,
  quantity,
  onToggle,
  onQuantityChange,
}: ProductLinkRowProps) {
  return (
    <tr
      className={`transition-colors hover:bg-[#1f1f22] ${
        isLinked ? "bg-[#d4a017]/5" : ""
      }`}
    >
      <td className="px-3 py-2.5 text-center">
        <div className="flex items-center justify-center">
          <Checkbox
            size="sm"
            aria-label={`Vincular ${product.name}`}
            checked={isLinked}
            onChange={() => onToggle(product.id)}
          />
        </div>
      </td>
      <td className="px-2.5 py-2.5">
        <p className="max-w-[160px] truncate font-medium text-white" title={product.name}>
          {product.name}
        </p>
      </td>
      <td className="px-2.5 py-2.5 text-gray-400 tabular-nums">
        {product.code}
      </td>
      <td className="px-2.5 py-2.5">
        <span className="inline-block rounded-full border border-[#2c2c2e] bg-[#202022] px-2 py-0.5 text-[10px] text-gray-300">
          {product.category || "—"}
        </span>
      </td>
      <td className="px-2.5 py-2.5 text-center">
        {isLinked ? (
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => onQuantityChange(product.id, e.target.value)}
            className="h-7 w-14 rounded-md border border-[#3a3a3e] bg-[#111] px-1.5 text-center text-xs text-white tabular-nums focus:border-[#d4a017] focus:outline-none"
            aria-label={`Quantidade de ${product.name}`}
          />
        ) : (
          <span className="text-gray-500">1 un</span>
        )}
      </td>
      <td className="px-2.5 py-2.5 text-right">
        {isLinked ? (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-400">
            <Link2 size={10} /> Vinculado
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full border border-[#2e2e30] bg-[#202022] px-2 py-0.5 text-[10px] text-gray-500">
            Sem vínculo
          </span>
        )}
      </td>
    </tr>
  );
});

export function InvoiceProductsDrawer({ invoice, onClose }: Props) {
  const { data: products = [], isLoading: loadingProducts } = useProducts();
  const { data: categories = [] } = useProductCategories();
  const syncMut = useSyncInvoiceProducts();

  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);

  // Map product_id -> quantity
  const [selectedMap, setSelectedMap] = useState<Map<string, number>>(() => {
    const initial = new Map<string, number>();
    for (const lp of invoice.linked_products ?? []) {
      initial.set(lp.product_id, lp.quantity || 1);
    }
    return initial;
  });

  // Travar scroll e fechar com ESC
  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  const filteredProducts = useMemo(() => {
    const term = deferredSearch.trim().toLowerCase();
    if (!term && !category) return products;
    return products.filter((p) => {
      if (category && p.category !== category) return false;
      if (!term) return true;
      return (
        p.name.toLowerCase().includes(term) ||
        p.code.toLowerCase().includes(term) ||
        (p.category ?? "").toLowerCase().includes(term)
      );
    });
  }, [products, deferredSearch, category]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const productById = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of products) map.set(p.id, p);
    return map;
  }, [products]);

  const linkedList = useMemo(() => {
    return Array.from(selectedMap.entries()).map(([productId, quantity]) => {
      const fromCatalog = productById.get(productId);
      const fromInvoice = invoice.linked_products?.find((lp) => lp.product_id === productId)?.product;
      return {
        productId,
        quantity,
        name: fromCatalog?.name ?? fromInvoice?.name ?? "Produto",
        code: fromCatalog?.code ?? fromInvoice?.code ?? "",
        imageUrl: fromCatalog?.image_url ?? fromInvoice?.image_url ?? null,
      };
    });
  }, [selectedMap, productById, invoice.linked_products]);

  const isEntry = (invoice.type ?? "exit") === "entry";

  const toggleProduct = useCallback((productId: string) => {
    setSelectedMap((prev) => {
      const next = new Map(prev);
      if (next.has(productId)) {
        next.delete(productId);
      } else {
        next.set(productId, 1);
      }
      return next;
    });
  }, []);

  const updateQuantity = useCallback((productId: string, raw: string) => {
    const qty = Math.max(1, parseInt(raw, 10) || 1);
    setSelectedMap((prev) => {
      const next = new Map(prev);
      next.set(productId, qty);
      return next;
    });
  }, []);

  const toggleAllVisible = useCallback(() => {
    if (paginatedProducts.length === 0) return;
    setSelectedMap((prev) => {
      const allSelected = paginatedProducts.every((p) => prev.has(p.id));
      const next = new Map(prev);
      if (allSelected) {
        for (const p of paginatedProducts) next.delete(p.id);
      } else {
        for (const p of paginatedProducts) {
          if (!next.has(p.id)) next.set(p.id, 1);
        }
      }
      return next;
    });
  }, [paginatedProducts]);

  async function handleSave() {
    const items = Array.from(selectedMap.entries()).map(([product_id, quantity]) => ({
      product_id,
      quantity,
    }));

    try {
      await syncMut.mutateAsync({ invoiceId: invoice.id, items });
      toast.success(
        items.length === 0
          ? "Vínculos removidos da nota."
          : `${items.length} ${items.length === 1 ? "produto vinculado" : "produtos vinculados"} à NF ${invoice.invoice_number}.`
      );
      onClose();
    } catch (err) {
      console.error("Erro ao vincular produtos:", err);
      const rawErr = err as { message?: string; code?: string } | null;
      const msg = err instanceof Error ? err.message : rawErr?.message ?? "";
      if (
        rawErr?.code === "42P01" ||
        rawErr?.code === "PGRST205" ||
        /invoice_products/i.test(msg)
      ) {
        toast.error(
          "A tabela 'invoice_products' ainda não foi criada no Supabase. Execute supabase/migrations/004_invoice_products.sql no SQL Editor."
        );
      } else {
        toast.error(`Erro ao salvar vínculos${msg ? `: ${msg}` : "."}`);
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop leve (sem backdrop-blur pesado sobre a tela toda) */}
      <div
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Vincular produtos à nota"
        className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[#2a2a2c] bg-[#141416] shadow-2xl animate-slide-in-right"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#242426] px-5 py-4">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-[#d4a017]/15 text-[#e8b82a]">
              <Link2 size={16} />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Vincular produtos à nota</h2>
              <p className="text-xs text-gray-500">
                Associe um ou mais produtos a esta nota fiscal para rastreabilidade.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel"
            className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-[#242426] hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Resumo da Nota */}
          <div className="rounded-xl border border-[#28282a] bg-[#18181b] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg border border-[#d4a017]/25 bg-[#d4a017]/10 text-[#e8b82a]">
                  <FileText size={16} />
                </div>
                <div>
                  <p className="text-sm font-bold text-white tabular-nums">
                    NF {invoice.invoice_number}
                    {invoice.series ? (
                      <span className="ml-1.5 text-xs font-normal text-gray-500">
                        Série {invoice.series}
                      </span>
                    ) : null}
                  </p>
                  <p className="text-xs text-gray-400">
                    {isEntry ? "Fornecedor" : "Cliente"}:{" "}
                    <span className="text-gray-200">{invoice.client_name ?? "—"}</span>
                  </p>
                </div>
              </div>

              {isEntry ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                  <ArrowDown size={11} /> Entrada
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md border border-[#d4a017]/30 bg-[#d4a017]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#e8b82a]">
                  <ArrowUp size={11} /> Saída
                </span>
              )}
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-[#242426] pt-2.5 text-xs">
              <span className="text-gray-400">
                Valor:{" "}
                <strong className="font-semibold text-white tabular-nums">
                  {formatCurrency(invoice.amount, invoice.currency)}
                </strong>
              </span>
              <span className="text-gray-600">|</span>
              <span className="text-gray-400">
                Data:{" "}
                <strong className="font-semibold text-white tabular-nums">
                  {formatDate(invoice.issue_date)}
                </strong>
              </span>
            </div>
          </div>

          {/* Selecionar produtos */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-white">Selecionar produtos para vínculo</h3>
              <span className="text-[11px] text-gray-500 tabular-nums">
                {filteredProducts.length} {filteredProducts.length === 1 ? "produto" : "produtos"}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="min-w-[200px] flex-1">
                <Input
                  placeholder="Buscar produto por nome, SKU ou código"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  leftIcon={<Search size={14} />}
                />
              </div>
              <div className="w-40">
                <FilterSelect
                  value={category}
                  onChange={(val) => {
                    setCategory(val);
                    setPage(1);
                  }}
                  options={categories.map((c) => ({ value: c, label: c }))}
                  placeholder="Categoria"
                />
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-[#262628] bg-[#18181a]">
              <div className="max-h-[300px] overflow-y-auto">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 z-10 border-b border-[#262628] bg-[#121214]">
                    <tr>
                      <th className="w-10 px-3 py-2.5 text-center">
                        <div className="flex items-center justify-center">
                          <Checkbox
                            size="sm"
                            aria-label="Selecionar todos da página"
                            checked={
                              paginatedProducts.length > 0 &&
                              paginatedProducts.every((p) => selectedMap.has(p.id))
                            }
                            onChange={toggleAllVisible}
                          />
                        </div>
                      </th>
                      <th className="px-2.5 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                        Produto
                      </th>
                      <th className="px-2.5 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                        SKU / Código
                      </th>
                      <th className="px-2.5 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                        Categoria
                      </th>
                      <th className="px-2.5 py-2.5 text-center text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                        Qtde
                      </th>
                      <th className="px-2.5 py-2.5 text-right text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                        Vínculo
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#222]">
                    {loadingProducts ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center">
                          <div className="mx-auto h-5 w-5 animate-spin rounded-full border border-[#d4a017] border-t-transparent" />
                        </td>
                      </tr>
                    ) : paginatedProducts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-gray-500">
                          Nenhum produto encontrado.
                        </td>
                      </tr>
                    ) : (
                      paginatedProducts.map((product) => (
                        <ProductLinkRow
                          key={product.id}
                          product={product}
                          isLinked={selectedMap.has(product.id)}
                          quantity={selectedMap.get(product.id) ?? 1}
                          onToggle={toggleProduct}
                          onQuantityChange={updateQuantity}
                        />
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Paginação interna para manter o DOM sempre leve */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-[#242426] bg-[#121214] px-3 py-2 text-[11px] text-gray-400">
                  <span className="tabular-nums">
                    {(safePage - 1) * PAGE_SIZE + 1} –{" "}
                    {Math.min(safePage * PAGE_SIZE, filteredProducts.length)} de{" "}
                    {filteredProducts.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="rounded border border-[#2a2a2c] p-1 text-gray-400 hover:bg-[#242426] hover:text-white disabled:opacity-30"
                      aria-label="Página anterior de produtos"
                    >
                      <ChevronLeft size={13} />
                    </button>
                    <span className="px-2 font-medium text-white tabular-nums">
                      {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="rounded border border-[#2a2a2c] p-1 text-gray-400 hover:bg-[#242426] hover:text-white disabled:opacity-30"
                      aria-label="Próxima página de produtos"
                    >
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Produtos já vinculados */}
          <div className="rounded-xl border border-[#262628] bg-[#18181a] p-3.5">
            <div className="mb-2.5 flex items-center gap-2">
              <Link2 size={14} className="text-[#e8b82a]" />
              <h3 className="text-xs font-semibold text-white">
                Produtos já vinculados ({linkedList.length})
              </h3>
            </div>

            {linkedList.length === 0 ? (
              <p className="text-xs text-gray-500">
                Nenhum produto selecionado. Marque um ou mais produtos na lista acima.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {linkedList.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#2c2c2e] bg-[#141416] px-2.5 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          loading="lazy"
                          className="h-7 w-7 flex-shrink-0 rounded-md object-cover border border-[#2a2a2c]"
                        />
                      ) : (
                        <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-md border border-[#2a2a2c] bg-[#1c1c1e] text-[#e8b82a]">
                          <Package size={13} />
                        </div>
                      )}
                      <span className="truncate text-xs font-medium text-white" title={item.name}>
                        {item.name}
                      </span>
                    </div>
                    <div className="flex flex-shrink-0 items-center gap-1.5">
                      <span className="rounded bg-[#242426] px-1.5 py-0.5 text-[10px] font-medium text-gray-300 tabular-nums">
                        {item.quantity} un
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleProduct(item.productId)}
                        className="rounded p-0.5 text-gray-500 transition-colors hover:bg-red-500/10 hover:text-red-400"
                        title="Desvincular produto"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[#242426] px-5 py-3.5">
          <Button variant="secondary" onClick={onClose} disabled={syncMut.isPending}>
            Cancelar
          </Button>
          <Button
            icon={<Link2 size={14} />}
            loading={syncMut.isPending}
            onClick={handleSave}
          >
            Salvar vínculos
          </Button>
        </div>
      </aside>
    </div>
  );
}
