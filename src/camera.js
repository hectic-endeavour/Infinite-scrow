const W = 1000;

export class Camera {
  constructor(app, root) {
    this.app = app;
    this.root = root;
    this.node = root; // the image we're measuring from
    this.current = this.home();
    this.target = this.home();
    this.bindInput();
    app.ticker.add((ticker) => this.update(ticker.deltaMS));
  }

  fitScale() {
    const { width, height } = this.app.screen;
    return Math.min(width / W, height / this.root.h);
  }

  home() {
    const scale = this.fitScale();
    return {
      scale,
      x: (this.app.screen.width - W * scale) / 2,
      y: (this.app.screen.height - this.root.h * scale) / 2,
    };
  }

  // Top-left corner of an image, in its parent's units
  corner(node) {
    return {
      left: node.x * W - (node.width * W) / 2,
      top: node.y * node.parent.h - (node.width * node.h) / 2,
    };
  }

  down(view, node) {
    const { left, top } = this.corner(node);
    view.x += left * view.scale;
    view.y += top * view.scale;
    view.scale *= node.width;
    return view;
  }

  up(view, node) {
    const { left, top } = this.corner(node);
    view.scale /= node.width;
    view.x -= left * view.scale;
    view.y -= top * view.scale;
  }

  covers(view, node) {
    const { width, height } = this.app.screen;
    return view.x <= 0 && view.y <= 0 &&
      view.x + W * view.scale >= width &&
      view.y + node.h * view.scale >= height;
  }

  path() {
    const path = [];
    for (let n = this.node; n.parent; n = n.parent) path.unshift(n);
    return path;
  }

  reset() {
    const view = this.home();
    this.path().forEach((n) => this.down(view, n));
    this.target = view;
  }

  zoom(cx, cy, factor, immediate = false) {
    const fit = this.fitScale();
    const min = this.path().reduce((m, n) => m * n.width, fit * 0.5);
    const max = (fit * 20) / Math.min(1, ...this.node.children.map((c) => c.width));
    const next = Math.min(Math.max(this.target.scale * factor, min), max);
    const applied = next / this.target.scale;

    for (const v of immediate ? [this.current, this.target] : [this.target]) {
      v.x = cx - (cx - v.x) * applied;
      v.y = cy - (cy - v.y) * applied;
      v.scale *= applied;
    }
  }

  pan(dx, dy) {
    for (const v of [this.current, this.target]) {
      v.x += dx;
      v.y += dy;
    }
  }

  bindInput() {
    const canvas = this.app.canvas;
    const pointers = new Map();

    const measure = () => {
      const [a, b] = [...pointers.values()];
      if (!b) return { x: a.x, y: a.y, distance: 0 };
      return {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        distance: Math.hypot(a.x - b.x, a.y - b.y),
      };
    };

    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      let delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      if (e.ctrlKey) delta *= 10;
      delta = Math.max(-300, Math.min(300, delta));
      this.zoom(e.clientX, e.clientY, Math.exp(-delta * 0.0015));
    }, { passive: false });

    canvas.addEventListener("pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) return;
      const before = measure();
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const after = measure();
      this.pan(after.x - before.x, after.y - before.y);
      if (before.distance && after.distance) {
        this.zoom(after.x, after.y, after.distance / before.distance, true);
      }
    });

    const release = (e) => pointers.delete(e.pointerId);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
  }

  update(deltaMS) {
    const k = 1 - Math.exp(-deltaMS / 80);
    for (const key of ["x", "y", "scale"]) {
      this.current[key] += (this.target[key] - this.current[key]) * k;
    }

    // Step into whichever child covers the screen
    let next;
    while ((next = this.node.children.find((c) =>
      this.covers(this.down({ ...this.current }, c), c)))) {
      this.down(this.current, next);
      this.down(this.target, next);
      this.node = next;
    }
    // Step back out when its edges come into view
    while (this.node.parent && !this.covers(this.current, this.node)) {
      this.up(this.current, this.node);
      this.up(this.target, this.node);
      this.node = this.node.parent;
    }
    this.draw();
  }

  draw() {
    const hide = (node) => {
      node.sprite.visible = false;
      node.children.forEach(hide);
    };
    const show = (node, view) => {
      if (W * view.scale < 1) return;
      node.sprite.visible = true;
      node.sprite.position.set(view.x, view.y);
      node.sprite.setSize(W * view.scale, node.h * view.scale);
      node.children.forEach((c) => show(c, this.down({ ...view }, c)));
    };
    hide(this.root);
    show(this.node, this.current);
  }
}