CREATE OR REPLACE FUNCTION validate_scan_rpc(p_token text, p_pos_device_id text)
RETURNS jsonb AS $$
DECLARE
    v_user_id text;
    v_expires_at timestamptz;
    v_user_status text;
    v_menu_id bigint;
    v_menu_name text;
    v_menu_type text;
    v_scan_time timestamptz;
    v_user_full_name text;
BEGIN
    -- 1. Check token
    SELECT user_id, expires_at INTO v_user_id, v_expires_at 
    FROM qr_tokens WHERE token = p_token;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'invalid_qr');
    END IF;

    IF v_expires_at < now() THEN
        RETURN jsonb_build_object('status', 'expired_qr');
    END IF;

    -- 2. Check user status
    SELECT status, full_name INTO v_user_status, v_user_full_name 
    FROM users WHERE user_id = v_user_id;

    IF v_user_status != 'active' THEN
        RETURN jsonb_build_object('status', 'inactive');
    END IF;

    -- 3. Check registration for today
    SELECT menu_id INTO v_menu_id 
    FROM registrations 
    WHERE user_id = v_user_id AND date = current_date;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('status', 'not_registered');
    END IF;

    -- 4. Get Menu details
    SELECT menu_name, menu_type INTO v_menu_name, v_menu_type
    FROM menu_plans WHERE menu_id = v_menu_id;

    -- 5. Insert into scan_logs
    BEGIN
        INSERT INTO scan_logs (user_id, date, menu_id, pos_device_id, status)
        VALUES (v_user_id, current_date, v_menu_id, p_pos_device_id, 'success')
        RETURNING scan_time INTO v_scan_time;
    EXCEPTION WHEN unique_violation THEN
        -- duplicate
        SELECT scan_time INTO v_scan_time FROM scan_logs 
        WHERE user_id = v_user_id AND date = current_date;
        RETURN jsonb_build_object(
            'status', 'duplicate', 
            'scannedAt', v_scan_time,
            'userName', v_user_full_name
        );
    END;

    -- 6. Success
    RETURN jsonb_build_object(
        'status', 'success', 
        'userName', v_user_full_name, 
        'menuName', v_menu_name, 
        'menuType', v_menu_type
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
