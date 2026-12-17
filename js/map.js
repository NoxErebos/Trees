document.addEventListener('DOMContentLoaded', async () => {
  const markerLayer = document.getElementById('tree-markers');
  const mapStage = document.getElementById('map-stage');
  const mapViewport = document.getElementById('map-viewport');
  if (!markerLayer || !mapStage || !mapViewport) return;

  let zoom = 1;
  const setZoom = () => {
    mapStage.style.transform = `scale(${zoom})`;
    mapStage.style.marginBottom = `${(zoom - 1) * mapStage.offsetHeight}px`;
  };

  const waitForLayout = () => new Promise(resolve => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });

  const highlightAndCenterMarker = async marker => {
    if (!marker) return;

    // Clear any previous selection and apply a persistent, unmistakable state.
    markerLayer.querySelectorAll('.tree-marker.is-selected').forEach(pin => {
      pin.classList.remove('is-selected', 'selected-marker', 'marker-arrival');
      pin.removeAttribute('aria-current');
    });
    marker.classList.add('is-selected', 'selected-marker');
    marker.setAttribute('aria-current', 'location');

    // Add enough trailing page space so a marker near the bottom of the map
    // can still be brought to the vertical center of the browser window.
    const currentPadding = parseFloat(getComputedStyle(document.body).paddingBottom) || 0;
    document.body.style.paddingBottom = `${Math.max(currentPadding, window.innerHeight)}px`;

    await waitForLayout();

    // scrollIntoView scrolls every relevant scroll container: the map viewport
    // first, then the document. This is more reliable than manually changing
    // scrollTop and window.scrollY independently.
    marker.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
      inline: 'center'
    });

    marker.classList.add('marker-arrival');

    // Correct any residual vertical offset after nested smooth scrolling ends.
    window.setTimeout(() => {
      const rect = marker.getBoundingClientRect();
      const markerCenter = rect.top + rect.height / 2;
      const desiredCenter = window.innerHeight / 2;
      const delta = markerCenter - desiredCenter;
      if (Math.abs(delta) > 4) {
        window.scrollBy({ top: delta, behavior: 'smooth' });
      }
    }, 850);

    window.setTimeout(() => marker.classList.remove('marker-arrival'), 2400);
  };

  try {
    const response = await fetch('data/catalogue.json');
    if (!response.ok) throw new Error(`Could not load catalogue (${response.status})`);
    const trees = await response.json();
    const markerById = new Map();

    trees.forEach(tree => {
      const id = String(tree.id);
      const marker = document.createElement('a');
      marker.id = `tree-${id}`;
      marker.dataset.treeId = id;
      marker.className = 'tree-marker';
      marker.href = `catalogue.html?tree=${encodeURIComponent(id)}`;
      marker.style.left = `${tree.mapX}%`;
      marker.style.top = `${tree.mapY}%`;
      marker.dataset.title = `#${id} · ${tree.common}`;
      marker.setAttribute('aria-label', `Tree ${id}: ${tree.common}. Open catalogue entry.`);
      marker.title = `${tree.common} (#${id})`;
      markerLayer.appendChild(marker);
      markerById.set(id, marker);
    });

    const selectedId = new URL(window.location.href).searchParams.get('tree');
    if (selectedId !== null) {
      const selectedMarker = markerById.get(String(selectedId));
      if (selectedMarker) {
        const mapImage = mapStage.querySelector('.campus-map-image');
        if (mapImage && !mapImage.complete) {
          await new Promise(resolve => {
            mapImage.addEventListener('load', resolve, { once: true });
            mapImage.addEventListener('error', resolve, { once: true });
          });
        }
        if (mapImage?.decode) {
          try { await mapImage.decode(); } catch (_) { /* load event already handled */ }
        }
        await waitForLayout();
        await highlightAndCenterMarker(selectedMarker);
      } else {
        console.warn(`No campus marker matches tree ID "${selectedId}".`);
      }
    }
  } catch (error) {
    console.error('Campus map initialization failed:', error);
  }

  document.getElementById('zoom-in')?.addEventListener('click', () => {
    zoom = Math.min(2.2, zoom + 0.2);
    setZoom();
  });
  document.getElementById('zoom-out')?.addEventListener('click', () => {
    zoom = Math.max(1, zoom - 0.2);
    setZoom();
  });
  document.getElementById('zoom-reset')?.addEventListener('click', () => {
    zoom = 1;
    setZoom();
    mapViewport.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
  });

  let dragging = false;
  let startX = 0, startY = 0, startLeft = 0, startTop = 0;
  mapViewport.addEventListener('pointerdown', event => {
    if (event.target.closest('a')) return;
    dragging = true;
    startX = event.clientX;
    startY = event.clientY;
    startLeft = mapViewport.scrollLeft;
    startTop = mapViewport.scrollTop;
    mapViewport.classList.add('dragging');
    mapViewport.setPointerCapture(event.pointerId);
  });
  mapViewport.addEventListener('pointermove', event => {
    if (!dragging) return;
    mapViewport.scrollLeft = startLeft - (event.clientX - startX);
    mapViewport.scrollTop = startTop - (event.clientY - startY);
  });
  const stopDragging = () => {
    dragging = false;
    mapViewport.classList.remove('dragging');
  };
  mapViewport.addEventListener('pointerup', stopDragging);
  mapViewport.addEventListener('pointercancel', stopDragging);
});
