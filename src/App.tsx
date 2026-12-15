import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppLayout } from "@/components/layout/AppLayout";
import { LoginView } from "@/views/Login/LoginView";
import { DashboardView } from "@/views/Dashboard/DashboardView";
import { ProductsView } from "@/views/Products/ProductsView";
import { OwnersView } from "@/views/Owners/OwnersView";
import { SuppliersView } from "@/views/Suppliers/SuppliersView";
import { StockView } from "@/views/Stock/StockView";
import { InvoicesView } from "@/views/Invoices/InvoicesView";
import { FinancialView } from "@/views/Financial/FinancialView";
import { ReportsView } from "@/views/Reports/ReportsView";
import { UsersView } from "@/views/Users/UsersView";
import { SettingsView } from "@/views/Settings/SettingsView";
import { ProfileView } from "@/views/Profile/ProfileView";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginView />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardView />} />
              <Route path="produtos" element={<ProductsView />} />
              <Route path="donos" element={<OwnersView />} />
              <Route path="fornecedores" element={<SuppliersView />} />
              <Route path="estoque" element={<StockView />} />
              <Route path="notas-fiscais" element={<InvoicesView />} />
              <Route path="financeiro" element={<FinancialView />} />
              <Route path="relatorios" element={<ReportsView />} />
              <Route path="usuarios" element={<UsersView />} />
              <Route path="configuracoes" element={<SettingsView />} />
              <Route path="perfil" element={<ProfileView />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#1a1a1a",
              border: "1px solid #2a2a2a",
              color: "#f5f5f5",
            },
          }}
        />
      </AuthProvider>
    </QueryClientProvider>
  );
}
