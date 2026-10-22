import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useCreateChild, useDeleteChild } from "@/hooks/useChildren";
import type { ReactNode } from "react";

const { from, single, insert, remove } = vi.hoisted(() => ({ from: vi.fn(), single: vi.fn(), insert: vi.fn(), remove: vi.fn() }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "parent-1" } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>{children}</QueryClientProvider>;

describe("persistance du profil enfant", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const builder = { insert, delete: remove, select: vi.fn(), eq: vi.fn(), single };
    insert.mockReturnValue(builder); remove.mockReturnValue(builder);
    builder.select.mockReturnValue(builder); builder.eq.mockReturnValue(builder);
    from.mockReturnValue(builder);
    single.mockResolvedValue({ data: { id: "child-1" }, error: null });
  });
  it("ne duplique pas la relation parent créée par le serveur", async () => {
    const { result } = renderHook(() => useCreateChild(), { wrapper });
    await act(async () => { await result.current.mutateAsync({ first_name: "Léa", birth_date: "2026-01-01", gender: null, blood_type: null, allergies: [], doctor_name: null, birth_weight: null, birth_height: null, avatar_url: null }); });
    expect(from).toHaveBeenCalledTimes(1);
    expect(from).toHaveBeenCalledWith("children");
    expect(insert).toHaveBeenCalledTimes(1);
  });
  it("conserve la relation parent jusqu’à la suppression atomique", async () => {
    const { result } = renderHook(() => useDeleteChild(), { wrapper });
    await act(async () => { await result.current.mutateAsync("child-1"); });
    expect(from).toHaveBeenCalledTimes(1);
    expect(from).toHaveBeenCalledWith("children");
    expect(remove).toHaveBeenCalledTimes(1);
  });
  it("refuse de présenter une suppression sans confirmation comme réussie", async () => {
    single.mockResolvedValue({ data: null, error: { message: "Access denied" } });
    const { result } = renderHook(() => useDeleteChild(), { wrapper });
    await act(async () => { await expect(result.current.mutateAsync("child-1")).rejects.toMatchObject({ message: "Access denied" }); });
  });
});