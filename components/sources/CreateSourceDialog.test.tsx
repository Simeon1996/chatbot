import { describe, it, expect, vi, afterEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithClient } from "@/test/utils";
import { CreateSourceDialog } from "./CreateSourceDialog";

afterEach(() => vi.restoreAllMocks());

function stubCreate() {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true, status: 200, text: async () => JSON.stringify({ id: "s1" }),
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("CreateSourceDialog", () => {
  it("submits a local_path source built from guided fields", async () => {
    const fetchMock = stubCreate();
    renderWithClient(<CreateSourceDialog open onClose={() => {}} />);
    await userEvent.type(screen.getByLabelText(/name/i), "Handbook");
    await userEvent.selectOptions(screen.getByLabelText(/type/i), "local_path");
    await userEvent.type(screen.getByLabelText(/path/i), "/tmp/docs");
    await userEvent.click(screen.getByRole("button", { name: /create/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/backend/sources");
    const body = JSON.parse(init.body);
    expect(body.name).toBe("Handbook");
    expect(body.source_type).toBe("local_path");
    expect(body.config.path).toBe("/tmp/docs");
  });

  it("submits raw JSON config when advanced mode is on", async () => {
    const fetchMock = stubCreate();
    renderWithClient(<CreateSourceDialog open onClose={() => {}} />);
    await userEvent.type(screen.getByLabelText(/name/i), "API");
    await userEvent.selectOptions(screen.getByLabelText(/type/i), "url");
    await userEvent.click(screen.getByLabelText(/advanced/i));
    const json = screen.getByLabelText(/config json/i);
    await userEvent.clear(json);
    await userEvent.type(json, '{{"url":"https://x.com"}');
    await userEvent.click(screen.getByRole("button", { name: /create/i }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.config).toEqual({ url: "https://x.com" });
  });

  it("shows an error and does not submit when advanced JSON is invalid", async () => {
    const fetchMock = stubCreate();
    renderWithClient(<CreateSourceDialog open onClose={() => {}} />);
    await userEvent.type(screen.getByLabelText(/name/i), "Bad");
    await userEvent.selectOptions(screen.getByLabelText(/type/i), "url");
    await userEvent.click(screen.getByLabelText(/advanced/i));
    const json = screen.getByLabelText(/config json/i);
    await userEvent.clear(json);
    await userEvent.type(json, "not json");
    await userEvent.click(screen.getByRole("button", { name: /create/i }));
    expect(await screen.findByText(/config json is invalid/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
