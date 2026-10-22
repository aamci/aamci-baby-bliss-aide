import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bell, CalendarDays, Check, Settings } from "lucide-react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { useChildren } from "@/hooks/useChildren";
import { useReminders } from "@/hooks/useReminders";
import { supabase } from "@/integrations/supabase/client";

const Reminders = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [childId, setChildId] = useState("");
  const { data: children = [], isLoading: childrenLoading, isError: childrenError } = useChildren();
  const { active, upcoming, done, isLoading, isError: remindersError } = useReminders(childId || undefined);
  const history = useQuery({
    queryKey: ["notification-history", user?.id, childId],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return [];
      let query = supabase.from("push_notification_log").select("id, title, body, sent_at, child_id")
        .eq("user_id", user.id).order("sent_at", { ascending: false }).limit(100);
      if (childId) query = query.eq("child_id", childId);
      const { data, error } = await query;
      if (error) throw error;
      return data ?? [];
    },
  });
  const loading = childrenLoading || isLoading;

  return (
    <div className="px-4 pt-6 pb-8 space-y-6">
      <header className="flex items-center justify-between gap-3">
        <div><h1 className="text-xl font-bold text-foreground">Mes rappels</h1>
          <p className="text-sm text-muted-foreground">Parcours de soins et historique</p></div>
        <Button size="icon" variant="ghost" aria-label="Paramètres de notifications" onClick={() => navigate("/notification-settings")}><Settings /></Button>
      </header>
      <label className="block space-y-2 text-sm font-medium">
        Enfant
        <select value={childId} onChange={(event) => setChildId(event.target.value)} className="block w-full min-h-11 rounded-md border border-input bg-background px-3 text-foreground">
          <option value="">Tous mes enfants</option>
          {children.map((child) => <option key={child.id} value={child.id}>{child.first_name}</option>)}
        </select>
      </label>
      <div className="grid grid-cols-3 gap-3 border-y border-border py-4">
        {[{ label: "À prévoir", count: active.length }, { label: "À venir", count: upcoming.length }, { label: "Réalisés", count: done.length }].map((item) => (
          <div key={item.label}><p className="text-2xl font-bold text-foreground">{loading ? "—" : item.count}</p><p className="text-xs text-muted-foreground">{item.label}</p></div>
        ))}
      </div>
      {childrenError && <p role="alert" className="text-sm text-destructive">Impossible de charger vos enfants. Réessayez en rouvrant cette page.</p>}
      {remindersError && !childrenError && <p role="alert" className="text-sm text-destructive">Certains états de rappel n’ont pas pu être chargés. Réessayez en rouvrant cette page.</p>}
      {loading && <p role="status" className="text-sm text-muted-foreground">Chargement des rappels…</p>}
      {!loading && !childrenError && children.length === 0 && <Button variant="outline" onClick={() => navigate("/child-profile")}>Ajouter mon enfant</Button>}
      <Tabs defaultValue="upcoming">
        <TabsList className="w-full"><TabsTrigger value="upcoming" className="flex-1">Prochains</TabsTrigger><TabsTrigger value="history" className="flex-1">Historique</TabsTrigger></TabsList>
        <TabsContent value="upcoming" className="space-y-5 pt-3">
          {[{ title: "À prévoir maintenant", reminders: active }, { title: "Prochaines étapes", reminders: upcoming }].map((group) => (
            <section key={group.title} className="space-y-2">
              <h2 className="text-sm font-bold text-foreground">{group.title}</h2>
              {!loading && group.reminders.length === 0 && <p className="text-sm text-muted-foreground">Aucun rappel dans cette catégorie.</p>}
              {group.reminders.map((reminder) => <article key={reminder.key} className="rounded-md border border-border bg-card p-3 space-y-2">
                <p className="text-xs font-semibold text-primary">{reminder.child.first_name}</p>
                <h3 className="text-sm font-bold text-foreground">{reminder.step.title}</h3>
                <p className="text-xs text-muted-foreground">{reminder.windowLabel}</p>
                {reminder.snoozedUntil && <p className="text-xs text-primary">Reporté au {format(reminder.snoozedUntil, "d MMMM yyyy", { locale: fr })}</p>}
                <p className="text-sm text-muted-foreground">{reminder.message}</p>
                <Button variant="outline" onClick={() => navigate("/notifications")}><CalendarDays /> Voir les actions</Button>
              </article>)}
            </section>
          ))}
        </TabsContent>
        <TabsContent value="history" className="space-y-5 pt-3">
          <section className="space-y-2"><h2 className="text-sm font-bold text-foreground">Étapes réalisées</h2>
            {done.map((reminder) => <article key={reminder.key} className="flex items-start gap-3 border-b border-border py-3"><Check className="w-4 h-4 text-success shrink-0" /><div><h3 className="text-sm font-semibold">{reminder.step.title}</h3><p className="text-xs text-muted-foreground">{reminder.child.first_name}</p></div></article>)}
            {!done.length && !loading && <p className="text-sm text-muted-foreground">Aucune étape marquée comme faite.</p>}
          </section>
          <section className="space-y-2"><h2 className="text-sm font-bold text-foreground">Notifications envoyées · 100 dernières</h2>
            {history.isLoading && <p role="status" className="text-sm text-muted-foreground">Chargement de l’historique…</p>}
            {history.isError && <div role="alert"><p className="text-sm text-destructive">L’historique n’a pas pu être chargé.</p><Button variant="outline" onClick={() => history.refetch()}>Réessayer</Button></div>}
            {history.data?.map((notification) => <article key={notification.id} className="flex items-start gap-3 border-b border-border py-3"><Bell className="w-4 h-4 text-primary shrink-0" /><div className="min-w-0"><h3 className="text-sm font-semibold break-words">{notification.title}</h3><p className="text-xs text-muted-foreground">{format(parseISO(notification.sent_at), "d MMM yyyy 'à' HH:mm", { locale: fr })}</p>{notification.body && <p className="text-sm text-muted-foreground break-words mt-1">{notification.body}</p>}</div></article>)}
            {!history.isLoading && !history.isError && !history.data?.length && <p className="text-sm text-muted-foreground">Aucune notification envoyée pour le moment.</p>}
          </section>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Reminders;