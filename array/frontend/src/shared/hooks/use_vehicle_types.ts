"use client";
import { api_data } from "@/services/api_service";
import type { VehicleType } from "@/types/api";
import { use_async_data } from "./use_async_data";

export function use_vehicle_types() {
  return use_async_data((signal) => api_data<VehicleType[]>("/vehicle_types", { signal }), []);
}
