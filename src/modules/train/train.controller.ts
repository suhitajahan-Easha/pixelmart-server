import type { Request, Response } from "express"



const getAllTrains = async(req: Request, res: Response) =>{
    // const trains = await trainService.loadAllTrains();
    // res.send({data: trains})
     res.send({data: [11,12,13]})
}

export default {
    getAllTrains
}