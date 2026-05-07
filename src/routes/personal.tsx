import { createFileRoute } from "@tanstack/react-router";
import { Route as AuthRoute } from "./auth";

export const Route = createFileRoute("/personal")({
  head: () => ({
    meta: [
      { title: "Acceso a personal — TRES BRASEROS" },
      { name: "description", content: "Ingreso privado para administradores y repartidores de TRES BRASEROS." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PersonalAccessPage,
});

function PersonalAccessPage() {
  return <AuthRoute.options.component variant="personal" />;
}