"""Compare two readings of LIMIS 1282597244, independently in each view.

Run with Python and NumPy. Distances are ratios, not measured lengths.
Image landmarks are hand-picked on 915 px wide copies of the two museum
photographs. Furniture coordinates refer to the original survey grid, with
an estimated inset for feet and joinery. The open drawer and door are
excluded from the second fit. Neither photo provides an absolute scale.
"""
import numpy as np

# x, height, depth toward viewer; closed u,v; open u,v. First four points
# are the top corners, next four the feet and side, then frame and scrolls.
LANDMARKS = np.array([
    (-410,940,-260, 46,158, 41,135), (-410,940,260, 250,198, 222,176),
    (410,940,260, 835,169, 759,170), (410,940,-260, 573,137, 532,134),
    (-351,0,201, 280,848, 235,771), (351,0,201, 739,711, 655,662),
    (-386,86,-243, 89,678, 67,610), (-386,86,182, 246,786, 209,711),
    (-386,922,224, 257,211, 230,191), (-386,754,224, 257,339, 230,308),
    (-316,754,212, 312,335, 280,305), (-316,115,212, 301,754, 258,680),
    (0,115,211, 521,695, 454,640), (-351,726,229, 277,360, 245,327),
    (-351,307,229, 276,647, 235,589), (0,836,220, 554,258, -1,-1),
    (386,754,224, 793,287, -1,-1), (351,726,229, 773,306, -1,-1),
    (351,307,229, 749,545, -1,-1), (316,115,212, 714,646, -1,-1),
    (0,754,220, 541,311, -1,-1),
], dtype=float)


def project(camera, points):
    yaw, pitch, roll = np.radians(camera[:3])
    distance, focal, cx, cy = camera[3:7]
    x, y, z = points.T
    a = x*np.cos(yaw) - z*np.sin(yaw)
    b = x*np.sin(yaw) + z*np.cos(yaw)
    c = y*np.cos(pitch) - b*np.sin(pitch)
    scale = focal/(distance - y*np.sin(pitch) - b*np.cos(pitch))
    return np.column_stack((cx+scale*(a*np.cos(roll)+c*np.sin(roll)),
                            cy+scale*(a*np.sin(roll)-c*np.cos(roll))))


def measure(view, dimensions):
    uv = LANDMARKS[:, 3+2*view:5+2*view]
    visible = uv[:,0] >= 0
    grid = (LANDMARKS[visible,:3]-[0,470,0])/[820,940,520]
    centre = np.array([915, (939,850)[view]])/2

    def residuals(v):
        whd = dimensions or (v[7],940,v[8])
        delta = project(v, grid*whd) - uv[visible]
        # Allow off-centre cropping with a weak prior on the principal point.
        return np.r_[delta.ravel(), .08*(v[5:7]-centre)]

    v = np.array([-33,15,1,2500,1660,450,440]+([] if dimensions else [930,530]),float)
    step = 1e-5
    for _ in range(35):
        r = residuals(v)
        jac = np.column_stack([(residuals(v+h)-r)/step for h in np.eye(len(v))*step])
        v -= .65*np.linalg.lstsq(jac,r,rcond=None)[0]
    w,h,_ = dimensions or (v[7],940,v[8])
    rms = np.sqrt(np.mean(residuals(v)[:-2]**2))
    print(f'view {view+1}, {visible.sum()} landmarks, {dimensions or "free"}: '
          f'W/H {w/h:.4f}, RMS per coordinate {rms:.2f} px')


if __name__ == '__main__':
    for index in (0,1):
        for dims in ((820,940,520),(940,820,520),None):
            measure(index,dims)
