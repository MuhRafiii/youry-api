import { Request, Response } from "express";
import fetch from "node-fetch";
import { supabase } from "../clients/supabaseClient";

export const getChannelsByUser = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;

    const { data, error } = await supabase
      .from("user_channels")
      .select("id, channels(*)")
      .eq("user_id", userId);

    if (error) {
      return res.status(500).json({ message: error.message });
    }

    return res.status(200).json({
      status: "success",
      data,
    });
  } catch (err: any) {
    return res.status(500).json({ message: err.message });
  }
};

export const addChannel = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { channelUrl, channelName } = req.body;

    if (!channelUrl || !channelName) {
      return res
        .status(400)
        .json({ message: "channelUrl dan channelName wajib diisi" });
    }

    const YT_API_KEY = process.env.YOUTUBE_API_KEY;
    if (!YT_API_KEY) {
      return res.status(500).json({ message: "YouTube API key belum diset" });
    }

    // Fungsi ambil channelId via YouTube API
    const getChannelId = async (url: string) => {
      try {
        // Cek format URL
        const channelMatch = url.match(
          /youtube\.com\/channel\/(UC[0-9A-Za-z_-]{22})/
        );
        const usernameMatch = url.match(/youtube\.com\/@([a-zA-Z0-9_-]+)/);

        if (channelMatch) {
          // URL sudah format /channel/UCxxxx
          return { channelId: channelMatch[1], error: null };
        } else if (usernameMatch) {
          // URL format /@username → pakai Search API
          const username = usernameMatch[1];
          const apiUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(
            username
          )}&type=channel&key=${YT_API_KEY}&maxResults=1`;
          const response = await fetch(apiUrl);
          const data = (await response.json()) as {
            items: { id: { channelId: string } }[];
          };

          if (!response.ok) {
            return {
              channelId: null,
              error: `YouTube Search API error: ${JSON.stringify(data)}`,
            };
          }

          if (
            data.items &&
            data.items.length > 0 &&
            data.items[0].id?.channelId
          ) {
            return { channelId: data.items[0].id.channelId, error: null };
          } else {
            return {
              channelId: null,
              error: `Channel not found for username: ${username}`,
            };
          }
        } else {
          return { channelId: null, error: "Format URL tidak dikenali" };
        }
      } catch (err: any) {
        return { channelId: null, error: err.message || String(err) };
      }
    };

    const { channelId: youtubeChannelId, error: channelError } =
      await getChannelId(channelUrl);

    if (!youtubeChannelId) {
      return res.status(400).json({
        message: "Gagal mengambil YouTube channelId dari URL",
        url: channelUrl,
        error: channelError,
      });
    }

    console.log("[DEBUG] youtubeChannelId:", youtubeChannelId);

    // Cek channel sudah ada
    const { data: existingChannel, error: findError } = await supabase
      .from("channels")
      .select("*")
      .eq("channel_url", channelUrl)
      .single();

    if (findError && findError.code !== "PGRST116") {
      console.error("[DEBUG] Supabase findError:", findError);
      return res.status(500).json({ message: findError.message });
    }

    let channelId: string;
    if (existingChannel) {
      channelId = existingChannel.id;
    } else {
      const { data: newChannel, error: insertError } = await supabase
        .from("channels")
        .insert({
          channel_url: channelUrl,
          channel_name: channelName,
          youtube_channel_id: youtubeChannelId,
        })
        .select()
        .single();

      if (insertError) {
        console.error("[DEBUG] Supabase insertError:", insertError);
        return res.status(500).json({ message: insertError.message });
      }

      channelId = newChannel.id;
    }

    // Link user dengan channel
    const { data: existingUserChannel } = await supabase
      .from("user_channels")
      .select("*")
      .eq("user_id", userId)
      .eq("channel_id", channelId)
      .maybeSingle();

    if (existingUserChannel) {
      return res
        .status(400)
        .json({ message: "Channel sudah ada di daftar favorit kamu" });
    }

    const { data: newUserChannel, error: linkError } = await supabase
      .from("user_channels")
      .insert({ user_id: userId, channel_id: channelId })
      .select()
      .single();

    if (linkError) {
      console.error("[DEBUG] Supabase insert user_channel error:", linkError);
      return res.status(500).json({ message: linkError.message });
    }

    return res.status(201).json({
      status: "success",
      data: newUserChannel,
    });
  } catch (err: any) {
    console.error("[DEBUG] Catch err:", err);
    return res.status(500).json({ message: err.message });
  }
};

export const deleteChannel = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id
    const { channelId } = req.params;
    const { error } = await supabase.from("user_channels").delete().eq("user_id", userId).eq("channel_id", channelId);
    if (error) throw new Error(error.message);
    res.status(200).json({
      code: 200,
      status: "success",
      message: "Channel deleted",
    });
  } catch (err: any) {
    res.status(500).json({
      code: 500,
      status: "error",
      message: err.message || "Internal server error",
    });
  }
};
