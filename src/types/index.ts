export interface User {
  user_id: string;
  full_name: string;
  department: string;
  avatar_url?: string;
  role: 'user' | 'scanner' | 'admin';
  is_first_login: boolean;
  status: 'active' | 'inactive';
  updated_at: string;
}

export interface MenuPlan {
  menu_id: number;
  date: string; // YYYY-MM-DD
  menu_type: 'man' | 'chay' | 'douong';
  menu_name: string;
  image_url?: string;
  max_quantity?: number;
  is_active: boolean;
}

export interface Registration {
  reg_id: number;
  user_id: string;
  date: string; // YYYY-MM-DD
  menu_id: number;
  reg_type: 'single' | 'weekly';
  registered_by: string;
  created_at: string;
}

export interface ScanLog {
  scan_id: number;
  user_id: string;
  date: string; // YYYY-MM-DD
  menu_id: number;
  scan_time: string; // ISO 8601
  pos_device_id: string;
  status: 'success' | 'duplicate' | 'not_registered' | 'expired_qr';
}
