// The bar at rest. It only grows when there is something to show.
const compact = { width: 240, height: 42 };

// Keep the bar's top center as its anchor. A panel that grows near a
// display edge may have to shift, but closing it should undo that shift.
// Dragging either size establishes a new anchor on the current display.
class BarBounds {
  // At fractional scale Electron can report a larger size than we set.
  fit(screen, current, size = this.last ?? current) {
    const { bounds, workArea } = screen.getDisplayMatching(current);
    // Electron can return a display even when the bar's screen is gone.
    if (
      current.x + current.width <= bounds.x ||
      current.y + current.height <= bounds.y ||
      current.x >= bounds.x + bounds.width ||
      current.y >= bounds.y + bounds.height
    )
      return this.place(screen.getPrimaryDisplay().workArea, null, size);
    return this.place(workArea, current, size);
  }

  // Where the bar hangs, for a sheet that should line up with it.
  anchor() {
    return this.last && { center: this.center, top: this.last.y };
  }

  place(area, current, size = compact) {
    const within = (value, low, high) =>
      Math.min(high, Math.max(low, Math.ceil(value)));
    const maxWidth = Math.max(1, Math.min(area.width, 480));
    const width = within(size.width, Math.min(180, maxWidth), maxWidth);
    const maxHeight = Math.max(1, area.height - 24);
    const height = within(
      size.height,
      Math.min(compact.height, maxHeight),
      maxHeight,
    );
    if (!current) {
      this.center = area.x + area.width / 2;
      this.top = area.y + 7;
    } else if (
      !this.last ||
      Math.abs(current.x - this.last.x) > 1 ||
      Math.abs(current.y - this.last.y) > 1
    ) {
      this.center = current.x + (this.last?.width ?? current.width) / 2;
      this.top = current.y;
    }
    const x = Math.max(
      area.x,
      Math.min(
        Math.round(this.center - width / 2),
        area.x + area.width - width,
      ),
    );
    const y = Math.max(
      area.y,
      Math.min(this.top, area.y + area.height - height),
    );
    this.last = { x, y, width, height };
    return this.last;
  }
}
module.exports = { compact, BarBounds };
