import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { action, customers, products, workerUsername } = await req.json();

    // Action: add-customers
    if (action === "add-customers" && customers && Array.isArray(customers)) {
      const { data, error } = await supabase
        .from("customers")
        .insert(customers)
        .select();

      if (error) {
        console.error("Error adding customers:", error);
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: `Added ${data.length} customers successfully`,
          customers: data
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Action: add-products
    if (action === "add-products" && products && Array.isArray(products)) {
      const { data, error } = await supabase
        .from("products")
        .insert(products)
        .select();

      if (error) {
        console.error("Error adding products:", error);
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: `Added ${data.length} products successfully`,
          products: data
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Action: fix-worker-role
    if (action === "fix-worker-role" && workerUsername) {
      // Get worker
      const { data: worker, error: workerError } = await supabase
        .from("workers")
        .select("*")
        .eq("username", workerUsername)
        .single();

      if (workerError || !worker) {
        return new Response(
          JSON.stringify({ error: "Worker not found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Update worker role
      const { error: updateWorkerError } = await supabase
        .from("workers")
        .update({ role: "worker" })
        .eq("id", worker.id);

      if (updateWorkerError) {
        console.error("Error updating worker:", updateWorkerError);
        return new Response(
          JSON.stringify({ error: updateWorkerError.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Update user_roles
      const { error: updateRoleError } = await supabase
        .from("user_roles")
        .update({ role: "worker" })
        .eq("worker_id", worker.id);

      if (updateRoleError) {
        console.error("Error updating user_roles:", updateRoleError);
        return new Response(
          JSON.stringify({ error: updateRoleError.message }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          message: `Worker ${workerUsername} role updated to worker`,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
