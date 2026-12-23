/* Homepage tests, shown at /admin/homepage-test/<id>.
 * To add one: put a self-contained page in public/homepage-tests/<id>/index.html (copy "ocean" to start),
 * then add a line here. The page runs in its own frame, so its styles and scripts cannot touch the app. */
export const HOMEPAGE_TESTS = {
  ocean: {
    name: 'Ocean dive',
    about: 'The Sprout2STEM home page with PlanIt content: live sky, weather, holidays, snow and the submarine.',
    src: '/homepage-tests/ocean/index.html',
  },
};
