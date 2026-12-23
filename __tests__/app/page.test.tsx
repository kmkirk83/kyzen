import { render, screen } from "@testing-library/react";
import Home from "@/app/page";
describe("Home", () => {
  it("renders agency GEO reporting messaging", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { name: /losing citations to competitors/i })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Run a free citation audit/i }).length).toBeGreaterThan(0);
    expect(screen.getByText(/Proof, honestly/i)).toBeInTheDocument();
  });
});
