// Adapted from src/render/cesium/applicationViewer.js at 07bde486. See notices/.
export function createViewer(Cesium, container, creditContainer) {
  const viewer = new Cesium.Viewer(container, {
    timeline:false, animation:false, baseLayerPicker:false, geocoder:false, homeButton:false,
    sceneModePicker:false, navigationHelpButton:false, fullscreenButton:false,
    vrButton:false, selectionIndicator:false, infoBox:false, baseLayer:false,
    creditContainer, creditViewport:creditContainer, showRenderLoopErrors:false,
    contextOptions:{webgl:{preserveDrawingBuffer:true}}
  });
  viewer.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
  if (matchMedia('(pointer: coarse)').matches) viewer.scene.screenSpaceCameraController.zoomFactor *= 3;
  // Upstream zoomOutLimit / limitZoomOut, restricted to this 3D-only viewer.
  viewer.scene.preRender.addEventListener(() => {
    const angular = Math.atan(0.3 * Math.tan(viewer.camera.frustum.fovy / 2));
    const radius = Cesium.Ellipsoid.WGS84.maximumRadius;
    viewer.scene.screenSpaceCameraController.maximumZoomDistance = Math.max(
      radius / Math.sin(angular) - radius, viewer.camera.positionCartographic.height
    );
  });
  const rotate = viewer.camera.rotate;
  viewer.camera.rotate = function(axis, angle) {
    if (Cesium.Cartesian3.magnitudeSquared(axis) > 0) return rotate.call(this, axis, angle);
  };
  viewer.targetFrameRate = 45;
  return viewer;
}
