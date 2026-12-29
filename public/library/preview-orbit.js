import {OrbitControls as ThreeOrbitControls} from '../vendor/three/addons/controls/OrbitControls.js';
import {guardPreview} from './preview-input.js';

export class OrbitControls extends ThreeOrbitControls {
  connect(element) {
    super.connect(element);
    this.releaseInput = guardPreview(element);
  }

  disconnect() {
    this.releaseInput?.();
    super.disconnect();
  }
}
