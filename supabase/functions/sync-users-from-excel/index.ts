import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";
import * as XLSX from "https://esm.sh/xlsx@0.18.5";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const startTime = Date.now();
  let syncLogId: number | null = null;
  
  // Khởi tạo Supabase client với quyền Admin để thao tác Auth và bảng public (bypass RLS)
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

  try {
    // 1. Lấy thông tin user gọi API
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Unauthorized: Missing Authorization header');
    }
    const jwt = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(jwt);
    if (userError || !user) {
      throw new Error(`Unauthorized: ${userError?.message || 'Invalid user'}`);
    }

    // Kiểm tra role admin (bằng cách lấy từ bảng public.users)
    const { data: userData, error: profileError } = await supabaseAdmin
      .from('users')
      .select('role, user_id')
      .eq('auth_uid', user.id)
      .single();
    
    if (profileError || userData?.role !== 'admin') {
      throw new Error('Forbidden: Only admin can perform this action');
    }
    const adminUserId = userData.user_id;

    // 2. Tạo bản ghi sync_logs tạm (status = processing)
    // Tạm dùng 'partial_error' vì Enum không có 'processing', ta sẽ update sau. 
    // Chúng ta không ghi xuống DB ngay, ta sẽ tính toàn bộ rồi ghi 1 lần cuối hoặc cập nhật.
    
    // 3. Đọc formData để lấy file
    const formData = await req.formData();
    const file = formData.get('file');
    if (!file || !(file instanceof File)) {
      throw new Error('No file uploaded or invalid file');
    }

    // 4. Parse file
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(new Uint8Array(arrayBuffer), { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    // Đọc dưới dạng mảng 2 chiều để dễ tìm header
    const rawRows = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

    let headerRowIdx = -1;
    let codeIdx = -1, nameIdx = -1, deptIdx = -1, inIdx = -1;

    // 5. Xử lý logic nghiệp vụ
    // Tìm dòng chứa header 'Name' và 'Code'
    for (let i = 0; i < Math.min(20, rawRows.length); i++) {
      const row = rawRows[i];
      if (!row) continue;
      
      const codeI = row.findIndex(c => typeof c === 'string' && c.trim().toLowerCase() === 'code');
      const nameI = row.findIndex(c => typeof c === 'string' && c.trim().toLowerCase() === 'name');
      
      if (codeI !== -1 && nameI !== -1) {
        headerRowIdx = i;
        codeIdx = codeI;
        nameIdx = nameI;
        deptIdx = row.findIndex(c => typeof c === 'string' && c.toLowerCase().includes('departm'));
        
        const workI = row.findIndex(c => typeof c === 'string' && c.trim().toLowerCase() === 'work');
        if (workI !== -1) {
          inIdx = workI; // Cột 'In' thường nằm ở ô gộp của Work
        } else if (i + 1 < rawRows.length) {
          inIdx = rawRows[i + 1].findIndex(c => typeof c === 'string' && c.trim().toLowerCase() === 'in');
        }
        break;
      }
    }

    if (headerRowIdx === -1) {
      throw new Error('Không tìm thấy cột Code và Name trong file (Sai format).');
    }

    let newUsersCount = 0;
    let updatedUsersCount = 0;
    let errorCount = 0;
    const errors: any[] = [];
    
    // Lấy toàn bộ user hiện tại để đối chiếu siêu tốc
    const { data: existingUsers } = await supabaseAdmin.from('users').select('user_id');
    const existingUserIds = new Set((existingUsers || []).map(u => String(u.user_id).trim().toUpperCase()));

    const defaultPassword = Deno.env.get('DEFAULT_PASSWORD') || '123456';

    // Duyệt file
    for (let i = headerRowIdx + 1; i < rawRows.length; i++) {
      // Bỏ qua dòng phụ nếu không có code
      if (i === headerRowIdx + 1 && !rawRows[i][codeIdx]) continue;

      const row = rawRows[i];
      const rowNumber = i + 1; // Hiển thị dòng trong Excel (1-indexed)
      
      if (!row || !row[codeIdx]) continue;

      const inValue = inIdx !== -1 ? row[inIdx] : null;
      
      // Chỉ lấy nếu cột In có dữ liệu (giờ check-in)
      if (!inValue || inValue.toString().trim() === '') {
        continue;
      }

      const userId = row[codeIdx]?.toString().trim();
      const fullName = row[nameIdx]?.toString().trim();
      const department = deptIdx !== -1 ? row[deptIdx]?.toString().trim() : null;

      if (!userId || !fullName) {
        errorCount++;
        errors.push({ row: rowNumber, reason: 'Thiếu Mã nhân viên hoặc Họ tên bắt buộc' });
        continue;
      }

      const upperUserId = userId.toUpperCase();
      const email = `${upperUserId.toLowerCase()}@hirdaramani.com`;

      try {
        if (!existingUserIds.has(upperUserId)) {
          // Tạo user mới (Auth account)
          const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
            email,
            password: defaultPassword,
            email_confirm: true,
          });

          if (authError) throw new Error(`Lỗi tạo auth: ${authError.message}`);

          // Tạo identity manual nếu cần (tuỳ GoTrue version, nhưng createUser thông thường tự lo nếu email_confirm: true)
          // Để an toàn, chúng ta sẽ insert vào public.users bằng authData.user.id
          
          const { error: insertError } = await supabaseAdmin.from('users').insert({
            user_id: upperUserId,
            full_name: fullName,
            department: department,
            status: 'active',
            role: 'user',
            is_first_login: true,
            auth_uid: authData.user.id
          });
          if (insertError) throw new Error(`Lỗi insert public.users: ${insertError.message}`);
          
          existingUserIds.add(upperUserId);
          newUsersCount++;
        } else {
          // Update user
          const { error: updateError } = await supabaseAdmin.from('users').update({
            full_name: fullName,
            department: department,
            status: 'active',
          }).eq('user_id', upperUserId);
          
          if (updateError) throw new Error(`Lỗi update public.users: ${updateError.message}`);
          updatedUsersCount++;
        }
      } catch (err: any) {
        errorCount++;
        errors.push({ row: rowNumber, reason: err.message });
      }
    }

    const durationMs = Date.now() - startTime;
    const finalStatus = errorCount > 0 ? (newUsersCount + updatedUsersCount > 0 ? 'partial_error' : 'failed') : 'success';

    // 6. Ghi log
    const { error: logError } = await supabaseAdmin.from('sync_logs').insert({
      triggered_by: adminUserId,
      source: 'excel_upload',
      file_name: file.name,
      started_at: new Date(startTime).toISOString(),
      finished_at: new Date().toISOString(),
      new_users_count: newUsersCount,
      updated_users_count: updatedUsersCount,
      error_count: errorCount,
      error_detail: errors,
      status: finalStatus
    });

    if (logError) console.error('Lỗi lưu sync_logs:', logError);

    return new Response(JSON.stringify({ 
      success: true, 
      newUsers: newUsersCount, 
      updatedUsers: updatedUsersCount, 
      errors, 
      durationMs 
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
