# Landing page

[LandingAcademic](LandingAcademic.jsx) renders the course title and [course map](../shared/ConceptFlowchart.jsx) with a direct chapter link in the initial HTML. The overview compares the expected sum of two fair dice with a rolling window of twelve totals. The initial values are examples. Each roll replaces the oldest total.

## Exploring the course

[CourseWheel](map/CourseWheel.jsx) uses buttons for the seven chapters and the overview. Resting the pointer on a chapter previews it. Clicking or tapping holds that choice when the pointer leaves. Keyboard activation focuses the chapter link or the dice in the overview. The optional [examples](map/Example.jsx) load on demand and close with Escape.

[ChapterGrid](components/ChapterGrid.jsx) and the wheel share the same [diagrams](visualizations). Each card has one chapter link. The desktop [shortcuts](components/JourneyPath.jsx) show the corresponding card on hover and focus. Scroll and resize notifications share a single pending animation frame. [journeyPosition](components/journeyPosition.js) divides each grid row among its chapters so that even cards with identical vertical positions get distinct stops.

## Motion and checks

The [Blood module](../../../blood/README.md) supplies optional motion for dice, tiles and graph transitions. The underlying calculations and final positions work without WebAssembly. Diagrams respect reduced motion. Hover and focus animate only the active figure.

Run the [navigation and motion tests](../../../tests/motion) and [example checks](../../../tests/platform) from the repository root.

```sh
npm run test -- tests/motion tests/platform
```

For production build and route checks see the [project README](../../../README.md).
