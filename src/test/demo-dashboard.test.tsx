import { createMemoryHistory, createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { ViralClipAccount } from "@/components/viralclip/viralclip-account";
import { ViralClipSite } from "@/components/viralclip/viralclip-site";
import { ViralClipStudio } from "@/components/viralclip/viralclip-studio";
import { setDemoSession } from "@/lib/viralclip-demo-session";

// Mount the route components without the document shell. jsdom does not load its stylesheets.
const root = createRootRoute();
const routeTree = root.addChildren([
  createRoute({ getParentRoute: () => root, path: "/", component: ViralClipSite }),
  createRoute({ getParentRoute: () => root, path: "/account", component: ViralClipAccount }),
  createRoute({ getParentRoute: () => root, path: "/studio", component: ViralClipStudio }),
]);

function openPage(path: string) {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  render(<RouterProvider router={router} />);
  return router;
}

describe("ViralClip demo dashboard", () => {
  beforeEach(() => setDemoSession(false));

  it("starts a demo session directly from the homepage", async () => {
    const router = openPage("/");
    fireEvent.click(await screen.findByRole("link", { name: "Try the demo workspace" }));
    expect(await screen.findByText("Welcome, demo creator")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/studio");
  });

  it("opens the dashboard after demo sign-in and ends the session on sign-out", async () => {
    const router = openPage("/");
    const [dashboardLink] = await screen.findAllByRole("link", { name: "Dashboard" });
    if (!dashboardLink) throw new Error("The homepage is missing its dashboard link.");
    expect(dashboardLink).toHaveAttribute("href", "/account");
    fireEvent.click(dashboardLink);
    fireEvent.click(await screen.findByRole("button", { name: "Enter demo dashboard" }));
    expect(await screen.findByRole("heading", { name: "Creator dashboard" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/studio");
    expect(screen.getByText("Welcome, demo creator")).toBeInTheDocument();

    const shortcuts = screen.getByRole("navigation", { name: "Dashboard shortcuts" });
    fireEvent.click(within(shortcuts).getByRole("button", { name: /Browse sample projects/ }));
    expect(screen.getByRole("heading", { name: "My projects" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("heading", { name: "Sign in to ViralClip" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/account");
  });

  it("rejects an incorrect demo password and accepts the provided credentials", async () => {
    openPage("/account");
    fireEvent.click(await screen.findByText("Use the demo email and password"));
    const fill = screen.getByRole("button", { name: "Fill demo credentials" });
    fireEvent.click(fill);
    const password = screen.getByLabelText("Demo password");
    fireEvent.change(password, { target: { value: "wrong-password" } });
    fireEvent.submit(screen.getByLabelText("Demo credentials"));
    expect(screen.getByText("Use the example email and password shown below.")).toBeInTheDocument();

    fireEvent.click(fill);
    fireEvent.submit(screen.getByLabelText("Demo credentials"));
    expect(await screen.findByRole("heading", { name: "Creator dashboard" })).toBeInTheDocument();
  });
});
