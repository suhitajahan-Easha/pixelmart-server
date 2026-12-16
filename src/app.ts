import express, { type Express, type Request, type Response } from 'express';
import { trainRouter } from './modules/train/tran.routes.ts';
import router from './routes/index.ts';

const app: Express = express();
app.use(express.json());

// app.use('/trains',trainRouter)
app.use('/api/v1',router)

app.get('/', (req: Request, res: Response) => {
  res.send('Hi World!');
});

export default app;  