DO $$
DECLARE
  v_admin_uid uuid := gen_random_uuid();
  v_scanner_uid uuid := gen_random_uuid();
  v_user_uid uuid := gen_random_uuid();
BEGIN
  -- 1. Xoá identity cũ nếu có (xóa ở auth.users sẽ cascade sang identities)
  DELETE FROM auth.users WHERE email IN ('admin@hirdaramani.com', 'scanner@hirdaramani.com', 'user@hirdaramani.com', 'admin@canteen.local', 'scanner@canteen.local', 'user@canteen.local');
  DELETE FROM public.users WHERE user_id IN ('admin', 'scanner', 'user');

  -- 2. Khởi tạo tài khoản ADMIN
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, 
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change,
    raw_app_meta_data, raw_user_meta_data
  ) VALUES (
    v_admin_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 
    'admin@hirdaramani.com', crypt('123456', gen_salt('bf')), now(), now(), now(), '', '', '', '',
    '{"provider": "email", "providers": ["email"]}', '{}'
  );

  INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at)
  VALUES (gen_random_uuid(), v_admin_uid, v_admin_uid, format('{"sub":"%s","email":"%s"}', v_admin_uid::text, 'admin@hirdaramani.com')::jsonb, 'email', now(), now());


  -- 3. Khởi tạo tài khoản SCANNER
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, 
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change,
    raw_app_meta_data, raw_user_meta_data
  ) VALUES (
    v_scanner_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 
    'scanner@hirdaramani.com', crypt('123456', gen_salt('bf')), now(), now(), now(), '', '', '', '',
    '{"provider": "email", "providers": ["email"]}', '{}'
  );

  INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at)
  VALUES (gen_random_uuid(), v_scanner_uid, v_scanner_uid, format('{"sub":"%s","email":"%s"}', v_scanner_uid::text, 'scanner@hirdaramani.com')::jsonb, 'email', now(), now());


  -- 4. Khởi tạo tài khoản USER
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, 
    created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change,
    raw_app_meta_data, raw_user_meta_data
  ) VALUES (
    v_user_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 
    'user@hirdaramani.com', crypt('123456', gen_salt('bf')), now(), now(), now(), '', '', '', '',
    '{"provider": "email", "providers": ["email"]}', '{}'
  );

  INSERT INTO auth.identities (id, user_id, provider_id, identity_data, provider, created_at, updated_at)
  VALUES (gen_random_uuid(), v_user_uid, v_user_uid, format('{"sub":"%s","email":"%s"}', v_user_uid::text, 'user@hirdaramani.com')::jsonb, 'email', now(), now());


  -- 5. Liên kết vào bảng public.users với đúng Role
  INSERT INTO public.users (user_id, full_name, department, role, auth_uid, is_first_login, status)
  VALUES 
    ('admin', 'Quản trị viên', 'Ban Giám Đốc', 'admin', v_admin_uid, false, 'active'),
    ('scanner', 'Nhân viên Quét mã', 'Nhà ăn', 'scanner', v_scanner_uid, false, 'active'),
    ('user', 'Nhân viên Thường', 'Phòng IT', 'user', v_user_uid, false, 'active');
    
END $$;
