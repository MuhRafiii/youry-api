import { Request, Response } from "express";
import { gemini } from "../clients/geminiClient";
import { supabase } from "../clients/supabaseClient";

export const generateVideoSummary = async (req: Request, res: Response) => {
  try {
    const { channelId } = req.params;

    const { data: channel, error } = await supabase
      .from("channels")
      .select("*")
      .eq("id", channelId)
      .single();

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    if (!channel?.latest_video_id) {
      return res.status(404).json({
        success: false,
        message: "latest_video_id tidak ditemukan untuk channel ini",
      });
    }

    const videoId = channel.latest_video_id;

    const title = channel.latest_video_title;
    const description = channel.latest_video_description;

    const result = await gemini.generateContent(
      `Buat ringkasan singkat dari video YouTube ini berdasarkan judul dan deskripsinya.\n\nJudul: ${title}\n\nDeskripsi: ${description}`
    );

    const summary = result.response.text();

    return res.status(200).json({
      success: true,
      channelId,
      videoId,
      title,
      description,
      summary,
    });
  } catch (error: any) {
    console.error("Error generate summary:", error);
    return res.status(500).json({
      success: false,
      message: "Gagal generate summary",
      error: error.message,
    });
  }
};
