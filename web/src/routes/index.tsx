import { createFileRoute } from "@tanstack/react-router";
import { OneShot } from "../components/landing/OneShot";

export const Route = createFileRoute("/")({
  component: OneShot,
});
