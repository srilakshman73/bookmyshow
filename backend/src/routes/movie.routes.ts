import { Router } from 'express';
import { MovieController } from '../controllers/movie.controller.js';

const router = Router();

router.get('/', MovieController.getAllMovies);
router.get('/:id', MovieController.getMovieById);
router.get('/:id/shows', MovieController.getMovieShows);
router.get('/shows/:showId/layout', MovieController.getShowLayout);

export default router;
