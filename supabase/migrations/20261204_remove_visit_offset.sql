-- Remove artificial visitor base offset so site_visits returns exact measured counts
CREATE OR REPLACE FUNCTION record_site_visit(is_unique BOOLEAN)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    today_date DATE := CURRENT_DATE;
    today_views INT;
    today_uniques INT;
    total_uniques INT;
BEGIN
    INSERT INTO site_visits (date, page_views, unique_visitors, updated_at)
    VALUES (today_date, 1, CASE WHEN is_unique THEN 1 ELSE 0 END, NOW())
    ON CONFLICT (date)
    DO UPDATE SET
        page_views = site_visits.page_views + 1,
        unique_visitors = site_visits.unique_visitors + (CASE WHEN is_unique THEN 1 ELSE 0 END),
        updated_at = NOW()
    RETURNING page_views, unique_visitors INTO today_views, today_uniques;

    SELECT COALESCE(SUM(unique_visitors), 0)
    INTO total_uniques
    FROM site_visits;

    RETURN json_build_object(
        'today_views', today_views,
        'today_uniques', today_uniques,
        'total_uniques', total_uniques
    );
END;
$$;

CREATE OR REPLACE FUNCTION get_site_visit_stats()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    today_date DATE := CURRENT_DATE;
    today_views INT := 0;
    today_uniques INT := 0;
    total_uniques INT := 0;
BEGIN
    SELECT COALESCE(page_views, 0), COALESCE(unique_visitors, 0)
    INTO today_views, today_uniques
    FROM site_visits
    WHERE date = today_date;

    SELECT COALESCE(SUM(unique_visitors), 0)
    INTO total_uniques
    FROM site_visits;

    RETURN json_build_object(
        'today_views', COALESCE(today_views, 0),
        'today_uniques', COALESCE(today_uniques, 0),
        'total_uniques', total_uniques
    );
END;
$$;
