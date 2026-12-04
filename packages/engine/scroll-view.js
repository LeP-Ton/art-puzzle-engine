const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function boundedCenter(value, viewport, image) {
  const edge = Math.min(.5, viewport / image / 2);
  return clamp(value, edge, 1 - edge);
}

export function createScrollView({
  artwork, surface, world, initialCenterX = .5, minimap, onChange, onInspect,
  ignoreDragFrom = () => false, ignoreZoomFrom = () => false
}) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const pointers = new Map();
  const panKeys = new Set();
  let width, height, scale, left, top;
  let centerX = initialCenterX, centerY = .5, zoom = 1;
  let moveFrame = 0, targetZoom, gesture;
  let keyboardFrame = 0, keyboardTime = 0, keyboardSpeed = 0, keyboardSurface;
  let mapDrag, mapFrame = 0, mapTime = 0, trackWidth = 0, mapWidth = 0, displayedPosition;

  world.style.width = `${artwork.width}px`;
  world.style.height = `${artwork.height}px`;

  const fitScale = () => height / artwork.height;
  const maxZoom = () => Math.max(2.75, artwork.height / Math.max(1, height));

  function render() {
    zoom = clamp(zoom, 1, maxZoom());
    scale = fitScale() * zoom;
    const imageWidth = artwork.width * scale, imageHeight = artwork.height * scale;
    centerX = boundedCenter(centerX, width, imageWidth);
    centerY = boundedCenter(centerY, height, imageHeight);
    left = width / 2 - centerX * imageWidth;
    top = height / 2 - centerY * imageHeight;
    world.style.transform = `translate3d(${left}px,${top}px,0) scale(${scale})`;

    if (minimap) renderMinimap(imageWidth);
    onChange?.({ left, top, scale, zoom });
  }

  function resize() {
    width = Math.max(1, surface.clientWidth);
    height = Math.max(1, surface.clientHeight);
    render();
  }

  function stopAnimation() {
    cancelAnimationFrame(moveFrame);
    moveFrame = 0;
    targetZoom = undefined;
  }

  function stopKeyboardPan() {
    cancelAnimationFrame(keyboardFrame);
    keyboardFrame = 0;
    keyboardSpeed = 0;
    keyboardSurface = undefined;
    panKeys.clear();
  }

  function panTo(x, y = .5, nextZoom = zoom, offset = 0) {
    stopKeyboardPan();
    stopAnimation();
    const startX = centerX, startY = centerY, startZoom = zoom;
    targetZoom = clamp(nextZoom, 1, maxZoom());
    const targetScale = fitScale() * targetZoom;
    const imageWidth = artwork.width * targetScale;
    const targetX = boundedCenter(x - offset / imageWidth, width, imageWidth);
    const targetY = boundedCenter(y, height, artwork.height * targetScale);
    const start = performance.now();
    const duration = reducedMotion.matches ? 0 : 650;

    function animate(time) {
      const progress = duration ? Math.min(1, (time - start) / duration) : 1;
      const easing = 1 - Math.pow(1 - progress, 3);
      centerX = startX + (targetX - startX) * easing;
      centerY = startY + (targetY - startY) * easing;
      zoom = startZoom + (targetZoom - startZoom) * easing;
      render();
      if (progress < 1) moveFrame = requestAnimationFrame(animate);
      else stopAnimation();
    }

    moveFrame = requestAnimationFrame(animate);
  }

  function zoomBy(delta) {
    // 连按累积到上一次动画的目标比例，从当前画面平滑接续。
    panTo(centerX, centerY, (targetZoom ?? zoom) + delta);
  }

  function zoomAt(delta, x, y) {
    stopKeyboardPan();
    stopAnimation();
    const imageX = (x - left) / scale, imageY = (y - top) / scale;
    zoom = clamp(zoom + delta, 1, maxZoom());
    const nextScale = fitScale() * zoom;
    centerX = (imageX - (x - width / 2) / nextScale) / artwork.width;
    centerY = (imageY - (y - height / 2) / nextScale) / artwork.height;
    render();
  }

  function pointInSurface(event) {
    const bounds = surface.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  function pointerDistance() {
    const [first, second] = pointers.values();
    return Math.hypot(first.x - second.x, first.y - second.y);
  }

  surface.addEventListener('pointerdown', event => {
    if (event.button !== 0 || ignoreDragFrom(event.target)) return;
    stopKeyboardPan();
    stopAnimation();
    surface.setPointerCapture(event.pointerId);
    const point = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, point);
    if (pointers.size === 1) gesture = { start: point, previous: point, moved: false };
    else if (pointers.size === 2) gesture = { pinch: Math.max(1, pointerDistance()), zoom, moved: true };
  });

  surface.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId) || !gesture) return;
    const point = { x: event.clientX, y: event.clientY };
    pointers.set(event.pointerId, point);
    if (pointers.size === 2) {
      zoom = gesture.zoom * pointerDistance() / gesture.pinch;
      render();
      return;
    }
    if (gesture.pinch) return;

    if (Math.hypot(point.x - gesture.start.x, point.y - gesture.start.y) > 5) {
      gesture.moved = true;
      surface.classList.add('dragging');
    }
    if (gesture.moved) {
      centerX -= (point.x - gesture.previous.x) / (artwork.width * scale);
      centerY -= (point.y - gesture.previous.y) / (artwork.height * scale);
      render();
    }
    gesture.previous = point;
  });

  function endPointer(event) {
    if (!pointers.has(event.pointerId)) return;
    if (gesture && !gesture.moved && event.type === 'pointerup') {
      const { x, y } = pointInSurface(event);
      onInspect?.({ x, y, imageX: (x - left) / scale, imageY: (y - top) / scale, scale });
    }
    pointers.delete(event.pointerId);
    if (!pointers.size) {
      gesture = undefined;
      surface.classList.remove('dragging');
    }
  }

  surface.addEventListener('pointerup', endPointer);
  surface.addEventListener('pointercancel', endPointer);
  surface.addEventListener('lostpointercapture', endPointer);
  surface.addEventListener('wheel', event => {
    if (ignoreZoomFrom(event.target)) return;
    event.preventDefault();
    const { x, y } = pointInSurface(event);
    zoomAt(-Math.sign(event.deltaY) * .12, x, y);
  }, { passive: false });

  function animateKeyboard(time) {
    // 速度按屏幕像素每秒计算，避免不同刷新率或按键重复速率改变移动距离。
    const elapsed = clamp(time - keyboardTime, 0, 32);
    keyboardTime = time;
    const direction = Number(panKeys.has('ArrowRight')) - Number(panKeys.has('ArrowLeft'));
    const targetSpeed = direction * width * 1.1;
    keyboardSpeed += (targetSpeed - keyboardSpeed) * (1 - Math.exp(-elapsed / (direction ? 80 : 65)));
    centerX += keyboardSpeed * elapsed / 1000 / (artwork.width * scale);
    render();
    if (panKeys.size || Math.abs(keyboardSpeed) > .5) keyboardFrame = requestAnimationFrame(animateKeyboard);
    else stopKeyboardPan();
  }

  function startKeyboardPan(event) {
    if (event.target !== event.currentTarget || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === 'ArrowLeft' ? -1 : 1;
    if (reducedMotion.matches) {
      stopKeyboardPan();
      stopAnimation();
      centerX += direction * width / (artwork.width * scale) * .12;
      render();
      return;
    }
    if (event.repeat || panKeys.has(event.key)) return;
    stopAnimation();
    if (keyboardSurface && keyboardSurface !== event.currentTarget) stopKeyboardPan();
    keyboardSurface = event.currentTarget;
    panKeys.add(event.key);
    if (!keyboardFrame) {
      keyboardSpeed = direction * width * .35;
      keyboardTime = performance.now();
      keyboardFrame = requestAnimationFrame(animateKeyboard);
    }
  }

  surface.addEventListener('keydown', startKeyboardPan);
  surface.addEventListener('blur', stopKeyboardPan);
  window.addEventListener('keyup', event => panKeys.delete(event.key));
  window.addEventListener('blur', stopKeyboardPan);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopKeyboardPan();
      stopAnimation();
    }
  });

  function mapHalfWindow() {
    return Math.min(mapWidth, trackWidth, width / (artwork.width * scale) * trackWidth) / 2;
  }

  function revealMapWindow() {
    if (trackWidth <= mapWidth) return;
    const center = centerX * trackWidth, half = mapHalfWindow();
    const { viewport } = minimap;
    if (center - half < viewport.scrollLeft) viewport.scrollLeft = center - half;
    else if (center + half > viewport.scrollLeft + mapWidth) viewport.scrollLeft = center + half - mapWidth;
  }

  function renderMinimap(imageWidth) {
    minimap.marker.style.left = `${Math.max(0, -left / imageWidth) * 100}%`;
    minimap.marker.style.width = `${Math.min(1, width / imageWidth) * 100}%`;
    if (!mapDrag) revealMapWindow();
    const position = Math.round(centerX * 100);
    if (position !== displayedPosition) {
      minimap.viewport.setAttribute('aria-valuenow', position);
      displayedPosition = position;
    }
  }

  function moveMapDrag(elapsed) {
    const { viewport } = minimap;
    const center = mapDrag.x - mapDrag.left - mapDrag.offset;
    const maxScroll = Math.max(0, trackWidth - mapWidth);
    if (!maxScroll) {
      centerX = center / trackWidth;
      render();
      return false;
    }
    const minCenter = mapHalfWindow(), maxCenter = mapWidth - minCenter;
    const direction = center <= minCenter && center < maxCenter ? -1 : center >= maxCenter && center > minCenter ? 1 : 0;
    if (direction && elapsed) {
      // 视野框抵达可见边缘时，继续平移下方的预览图。
      const overrun = direction < 0 ? minCenter - center : center - maxCenter;
      const speed = Math.min(360, 150 + overrun * 5);
      mapDrag.scroll = clamp(mapDrag.scroll + direction * speed * elapsed / 1000, 0, maxScroll);
      viewport.scrollLeft = mapDrag.scroll;
    }
    centerX = (mapDrag.scroll + clamp(center, minCenter, maxCenter)) / trackWidth;
    render();
    return direction < 0 ? mapDrag.scroll > 0 : direction > 0 && mapDrag.scroll < maxScroll;
  }

  function animateMap(time) {
    const elapsed = clamp(time - mapTime, 0, 32);
    mapTime = time;
    mapFrame = moveMapDrag(elapsed) ? requestAnimationFrame(animateMap) : 0;
  }

  function stopMapDrag() {
    if (!mapDrag) return;
    const { id } = mapDrag;
    const { viewport } = minimap;
    mapDrag = undefined;
    cancelAnimationFrame(mapFrame);
    mapFrame = 0;
    if (viewport.hasPointerCapture(id)) viewport.releasePointerCapture(id);
    revealMapWindow();
  }

  function connectMinimap({ viewport, track }) {
    viewport.addEventListener('keydown', startKeyboardPan);
    viewport.addEventListener('blur', stopKeyboardPan);
    viewport.addEventListener('dragstart', event => event.preventDefault());
    viewport.addEventListener('pointerdown', event => {
      if (event.button !== 0 || !event.isPrimary || mapDrag || !trackWidth) return;
      event.preventDefault();
      stopKeyboardPan();
      stopAnimation();
      viewport.focus({ preventScroll: true });
      const mapLeft = viewport.getBoundingClientRect().left, scroll = viewport.scrollLeft;
      const position = event.clientX - mapLeft + scroll, offset = position - centerX * trackWidth;
      const grabbing = Math.abs(offset) <= width / (artwork.width * scale) * trackWidth / 2;
      // 点击框外时定位画卷，拖框时保留鼠标和视野中心的偏移。
      mapDrag = { id: event.pointerId, left: mapLeft, x: event.clientX, scroll, offset: grabbing ? offset : 0 };
      viewport.setPointerCapture(event.pointerId);
      if (!grabbing) {
        centerX = position / trackWidth;
        render();
      }
    });
    viewport.addEventListener('pointermove', event => {
      if (event.pointerId !== mapDrag?.id || event.clientX === mapDrag.x) return;
      mapDrag.x = event.clientX;
      const keepMoving = moveMapDrag(0);
      if (keepMoving && !mapFrame) {
        mapTime = performance.now();
        mapFrame = requestAnimationFrame(animateMap);
      } else if (!keepMoving) {
        cancelAnimationFrame(mapFrame);
        mapFrame = 0;
      }
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      viewport.addEventListener(type, event => {
        if (event.pointerId === mapDrag?.id) stopMapDrag();
      });
    }
    window.addEventListener('blur', stopMapDrag);
    window.addEventListener('resize', stopMapDrag);
    const observer = new ResizeObserver(() => {
      trackWidth = track.getBoundingClientRect().width;
      mapWidth = viewport.getBoundingClientRect().width;
      if (mapDrag) stopMapDrag();
      else revealMapWindow();
    });
    observer.observe(viewport);
    observer.observe(track);
  }

  if (minimap) connectMinimap(minimap);
  new ResizeObserver(resize).observe(surface);
  resize();

  return {
    panTo,
    zoomBy,
    stopKeyboardPan,
    resize,
    showNativePixels() { panTo(centerX, centerY, artwork.height / height); }
  };
}
