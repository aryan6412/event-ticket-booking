import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import EventCard from "../components/EventCard";
import BookingModal from "../components/BookingModal";

const futureEvent = {
  id: 1,
  event_code: "EVT-1",
  name: "Indie Echoes",
  venue: "Blue Note Arena",
  category: "concert",
  starts_at: "2028-06-15T18:30:00Z",
  ticket_price: "50.00",
  seats_available: 3,
};

describe("EventCard", () => {
  it("shows Selling fast threshold, barcode, and enabled Book button", () => {
    render(<EventCard event={futureEvent} onBook={vi.fn()} />);

    expect(screen.getByText("Indie Echoes")).toBeInTheDocument();
    expect(screen.getByText(/Selling fast/i)).toBeInTheDocument();
    expect(screen.getByText("₹50.00")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Ticket barcode for EVT-1")
    ).toBeInTheDocument();

    const btn = screen.getByRole("button", { name: /^book$/i });
    expect(btn).toBeEnabled();
  });

  it("shows House full and disables Book button with Sold out when seats_available is 0", () => {
    render(
      <EventCard
        event={{ ...futureEvent, seats_available: 0 }}
        onBook={vi.fn()}
      />
    );

    expect(screen.getByText("House full")).toBeInTheDocument();
    const btn = screen.getByRole("button", { name: /sold out/i });
    expect(btn).toBeDisabled();
  });

  it("disables Book button with Started reason when event has already started", () => {
    render(
      <EventCard
        event={{ ...futureEvent, starts_at: "2020-01-01T10:00:00Z" }}
        onBook={vi.fn()}
      />
    );

    const btn = screen.getByRole("button", { name: /started/i });
    expect(btn).toBeDisabled();
  });
});

describe("BookingModal", () => {
  it("enforces stepper min 1 / max seats_available and updates live total", async () => {
    const user = userEvent.setup();
    render(
      <BookingModal
        event={futureEvent}
        onClose={vi.fn()}
        onBook={vi.fn()}
      />
    );

    const minusBtn = screen.getByRole("button", { name: /decrease tickets/i });
    const plusBtn = screen.getByRole("button", { name: /increase tickets/i });

    expect(minusBtn).toBeDisabled();
    expect(screen.getByText("1 × ₹50.00 = ₹50.00")).toBeInTheDocument();

    await user.click(plusBtn);
    expect(screen.getByText("2 × ₹50.00 = ₹100.00")).toBeInTheDocument();
    expect(minusBtn).toBeEnabled();

    await user.click(plusBtn);
    expect(screen.getByText("3 × ₹50.00 = ₹150.00")).toBeInTheDocument();
    expect(plusBtn).toBeDisabled();
  });

  it("locks Confirm button while in flight and shows BOOKED stamp + Booked button on success", async () => {
    const user = userEvent.setup();
    let resolveBook;
    const onBook = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveBook = resolve;
        })
    );

    render(
      <BookingModal event={futureEvent} onClose={vi.fn()} onBook={onBook} />
    );

    const confirmBtn = screen.getByRole("button", { name: /confirm booking/i });
    await user.click(confirmBtn);

    const inflightBtn = screen.getByRole("button", { name: /booking/i });
    expect(inflightBtn).toBeDisabled();
    await user.click(inflightBtn);
    expect(onBook).toHaveBeenCalledTimes(1);

    resolveBook({
      booking: {
        id: 10,
        tickets: 1,
        total_price: "50.00",
        status: "confirmed",
      },
      remaining_seats: 2,
    });
    expect(await screen.findByText("BOOKED")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /booked ✓/i })
    ).toBeInTheDocument();
  });
});
