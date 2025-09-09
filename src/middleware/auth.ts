import { NextFunction, Request, Response } from "express";
import { supabase } from "../clients/supabaseClient";

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({ message: "Unauthorized: no token" });
    }

    const { data, error } = await supabase.auth.getUser(token);

    if (error || !data?.user) {
      return res.status(401).json({ message: "Unauthorized: invalid token" });
    }

    (req as any).user = data.user;
    next();
  } catch (err) {
    return res.status(500).json({
      message: "Auth middleware error",
      error: (err as Error).message,
    });
  }
}
