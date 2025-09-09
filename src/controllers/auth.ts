import axios from "axios";
import dotenv from "dotenv";
import { Request, Response } from "express";
import { supabase } from "../clients/supabaseClient";

dotenv.config();

export const register = async (req: Request, res: Response) => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        message: "Email, password, dan name wajib diisi",
      });
    }

    // Buat user pakai supabase auth
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    });

    if (error) throw error;

    // Insert juga ke tabel users
    const { error: insertError } = await supabase
      .from("users")
      .insert([{ id: data.user?.id, email, name }]);

    if (insertError) throw insertError;

    await axios.post(process.env.N8N_WEBHOOK_URL!, {
      email,
      name,
    });

    return res.status(201).json({
      success: true,
      message: "User berhasil register",
      user: { id: data.user?.id, email, name },
    });
  } catch (err: any) {
    return res.status(500).json({
      success: false,
      message: err.message || "Terjadi kesalahan pada server",
    });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email dan password wajib diisi",
      });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    res.cookie("token", data.session?.access_token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
    });

    return res.status(200).json({
      success: true,
      message: "Login berhasil",
      user: { id: data.user?.id, email, name: data.user?.user_metadata.name },
    });
  } catch (err: any) {
    return res.status(401).json({
      success: false,
      message: err.message || "Email atau password salah",
    });
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    res.clearCookie("token");
    return res.status(200).json({
      code: 200,
      status: "success",
      message: "Logout berhasil",
    });
  } catch (err: any) {
    return res.status(500).json({
      code: 500,
      status: "error",
      message: err.message || "Terjadi kesalahan pada server",
    });
  }
};
