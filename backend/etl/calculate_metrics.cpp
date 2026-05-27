#include <iostream>
#include <pqxx/pqxx>
#include "db_config.h"

void calculateAccountSnapshots(pqxx::connection& conn) {
    try {
        std::cout << "Calculating account metrics snapshots..." << std::endl;
        
        pqxx::work txn(conn);
        
        pqxx::result r = txn.exec(R"(
            WITH date_window AS (
                SELECT 
                    CURRENT_DATE as snap_date,
                    (CURRENT_DATE - INTERVAL '364 days')::date as window_start
            ),
            revenue_data AS (
                SELECT 
                    a.account_id,
                    COALESCE(SUM(c.bill_rate * c.duration_months), 0) as total_revenue
                FROM accounts a
                CROSS JOIN date_window dw
                LEFT JOIN requisitions rq ON rq.account_id = a.account_id
                LEFT JOIN consultants c ON c.requisition_id = rq.requisition_id
                WHERE c.consultant_id IS NULL
                   OR (c.start_date >= dw.window_start
                       OR (c.start_date < dw.window_start 
                           AND (c.end_date IS NULL OR c.end_date >= dw.window_start)))
                GROUP BY a.account_id
            ),
            margin_data AS (
                SELECT
                    a.account_id,
                    COALESCE(SUM((c.bill_rate - c.buy_rate - c.de_minimis) * c.duration_months), 0) as total_margin
                FROM accounts a
                CROSS JOIN date_window dw
                LEFT JOIN requisitions rq ON rq.account_id = a.account_id
                LEFT JOIN consultants c ON c.requisition_id = rq.requisition_id
                WHERE c.consultant_id IS NULL
                   OR (c.start_date >= dw.window_start
                       OR (c.start_date < dw.window_start 
                           AND (c.end_date IS NULL OR c.end_date >= dw.window_start)))
                GROUP BY a.account_id
            ),
            margin_percent AS (
                SELECT
                    a.account_id,
                    r.total_revenue,
                    m.total_margin,
                    CASE 
                        WHEN r.total_revenue = 0 THEN 0
                        ELSE ROUND((m.total_margin / r.total_revenue) * 100, 2)
                    END as margin_percentage
                FROM accounts a
                LEFT JOIN revenue_data r ON r.account_id = a.account_id
                LEFT JOIN margin_data m ON m.account_id = a.account_id
            ),
            active_projects AS (
                SELECT 
                    account_id,
                    COUNT(*) as active_project_count
                FROM projects
                WHERE status = 'ongoing'
                GROUP BY account_id
            ),
            active_placements AS (
                SELECT 
                    rq.account_id,
                    COUNT(*) as active_placement_count
                FROM consultants c
                JOIN requisitions rq ON rq.requisition_id = c.requisition_id
                WHERE c.status = 'active'
                  AND (c.end_date IS NULL OR c.end_date > CURRENT_DATE)
                GROUP BY rq.account_id
            ),
            account_tfi_data AS (
                SELECT
                    rq.account_id,
                    rq.requisition_id,
                    rq.qualified,
                    (rq.fill_date - rq.open_date) as days_to_fill,
                    CASE 
                        WHEN (rq.fill_date - rq.open_date) = 0 THEN 0
                        ELSE rq.qualified::numeric / (rq.fill_date - rq.open_date)
                    END as raw_tfi
                FROM requisitions rq
                CROSS JOIN date_window dw
                WHERE rq.status = 'filled'
                AND rq.open_date IS NOT NULL
                AND rq.fill_date IS NOT NULL
                AND rq.fill_date >= dw.window_start
            ),
            account_tfi_normalized AS (
                SELECT
                    account_id,
                    requisition_id,
                    raw_tfi,
                    CASE 
                        WHEN raw_tfi = 0 THEN 0
                        ELSE raw_tfi / (raw_tfi + 0.111)
                    END as normalized_tfi
                FROM account_tfi_data
            ),
            account_tfi_aggregated AS (
                SELECT
                    account_id,
                    AVG(normalized_tfi) as tfi_score
                FROM account_tfi_normalized
                GROUP BY account_id
            ),
            calculated AS (
                SELECT
                    a.account_id,
                    CURRENT_DATE as snapshot_date,
                    mp.total_revenue,
                    mp.total_margin,
                    mp.margin_percentage,
                    COALESCE(ap.active_project_count, 0) as active_project_count,
                    COALESCE(apl.active_placement_count, 0) as active_placement_count,
                    ROUND(mp.total_margin / 12, 2) as apv_score,
                    COALESCE(tfi.tfi_score, 0) as tfi_score
                FROM accounts a
                LEFT JOIN margin_percent mp ON mp.account_id = a.account_id
                LEFT JOIN active_projects ap ON ap.account_id = a.account_id
                LEFT JOIN active_placements apl ON apl.account_id = a.account_id
                LEFT JOIN account_tfi_aggregated tfi ON tfi.account_id = a.account_id
            )
            INSERT INTO account_metrics_snapshot 
                (account_id, snapshot_date, total_revenue, total_margin, margin_percentage, 
                 active_project_count, active_placement_count, apv_score, tfi_score)
            SELECT 
                account_id, snapshot_date, total_revenue, total_margin, margin_percentage,
                active_project_count, active_placement_count, apv_score, tfi_score
            FROM calculated
            ON CONFLICT (account_id, snapshot_date) DO UPDATE SET
                total_revenue = EXCLUDED.total_revenue,
                total_margin = EXCLUDED.total_margin,
                margin_percentage = EXCLUDED.margin_percentage,
                active_project_count = EXCLUDED.active_project_count,
                active_placement_count = EXCLUDED.active_placement_count,
                apv_score = EXCLUDED.apv_score,
                tfi_score = EXCLUDED.tfi_score
            RETURNING account_id, total_revenue, apv_score, tfi_score
        )");
        
        txn.commit();
        
        std::cout << "✓ Account snapshots complete: " << r.size() << " accounts processed" << std::endl;
        
        for (const auto& row : r) {
            std::cout << "  Account " << row["account_id"].as<int>() 
                      << ": Revenue=$" << row["total_revenue"].as<double>()
                      << ", APV=$" << row["apv_score"].as<double>()
                      << ", TFI=" << row["tfi_score"].as<double>()
                      << std::endl;
        }
        
    } catch (const std::exception &e) {
        std::cerr << "✗ Account snapshot failed: " << e.what() << std::endl;
        throw;
    }
}

void calculateRoleSnapshots(pqxx::connection& conn) {
    try {
        std::cout << "\nCalculating role metrics snapshots..." << std::endl;
        
        pqxx::work txn(conn);
        
        pqxx::result r = txn.exec(R"(
            WITH date_window AS (
                SELECT 
                    CURRENT_DATE as snap_date,
                    (CURRENT_DATE - INTERVAL '364 days')::date as window_start
            ),
            role_tfi_data AS (
                SELECT
                    rq.role_id,
                    rq.requisition_id,
                    rq.qualified,
                    (rq.fill_date - rq.open_date) as days_to_fill,
                    CASE 
                        WHEN (rq.fill_date - rq.open_date) = 0 THEN 0
                        ELSE rq.qualified::numeric / (rq.fill_date - rq.open_date)
                    END as raw_tfi
                FROM requisitions rq
                CROSS JOIN date_window dw
                WHERE rq.status = 'filled'
                AND rq.open_date IS NOT NULL
                AND rq.fill_date IS NOT NULL
                AND rq.fill_date >= dw.window_start
            ),
            role_tfi_normalized AS (
                SELECT
                    role_id,
                    requisition_id,
                    days_to_fill,
                    qualified,
                    raw_tfi,
                    CASE 
                        WHEN raw_tfi = 0 THEN 0
                        ELSE raw_tfi / (raw_tfi + 0.111)
                    END as normalized_tfi
                FROM role_tfi_data
            ),
            role_tfi_aggregated AS (
                SELECT
                    role_id,
                    AVG(normalized_tfi) as tfi_score
                FROM role_tfi_normalized
                GROUP BY role_id
            ),
            role_margin_data AS (
                SELECT
                    c.role_id,
                    SUM((c.bill_rate - c.buy_rate - c.de_minimis) * c.duration_months) as total_margin,
                    COUNT(*) as consultant_count
                FROM consultants c
                CROSS JOIN date_window dw
                WHERE c.status != 'terminated'
                  AND (c.start_date >= dw.window_start
                       OR (c.start_date < dw.window_start 
                           AND (c.end_date IS NULL OR c.end_date >= dw.window_start)))
                GROUP BY c.role_id
            ),
            calculated_roles AS (
                SELECT
                    r.role_id,
                    CURRENT_DATE as snapshot_date,
                    COALESCE(AVG(rtd.days_to_fill), 0) as avg_time_to_fill,
                    COALESCE(AVG(rtd.qualified), 0) as avg_qualified_candidates,
                    COALESCE(rta.tfi_score, 0) as tfi_score,
                    ROUND(COALESCE(rmd.total_margin / NULLIF(rmd.consultant_count, 0), 0), 2) as margin_per_hire
                FROM roles r
                LEFT JOIN role_tfi_data rtd ON rtd.role_id = r.role_id
                LEFT JOIN role_tfi_aggregated rta ON rta.role_id = r.role_id
                LEFT JOIN role_margin_data rmd ON rmd.role_id = r.role_id
                GROUP BY r.role_id, rta.tfi_score, rmd.total_margin, rmd.consultant_count
            )
            INSERT INTO role_metrics_snapshot
                (role_id, snapshot_date, avg_time_to_fill, avg_qualified_candidates, tfi_score, margin_per_hire)
            SELECT
                role_id, snapshot_date, avg_time_to_fill, avg_qualified_candidates, tfi_score, margin_per_hire
            FROM calculated_roles
            ON CONFLICT (role_id, snapshot_date) DO UPDATE SET
                avg_time_to_fill = EXCLUDED.avg_time_to_fill,
                avg_qualified_candidates = EXCLUDED.avg_qualified_candidates,
                tfi_score = EXCLUDED.tfi_score,
                margin_per_hire = EXCLUDED.margin_per_hire
            RETURNING role_id, snapshot_date, avg_time_to_fill, avg_qualified_candidates, tfi_score, margin_per_hire
        )");
        
        txn.commit();
        
        std::cout << "✓ Role snapshots complete: " << r.size() << " roles processed" << std::endl;
        
        for (const auto& row : r) {
            std::cout << "  Role " << row["role_id"].as<int>() 
                      << ": Avg Days=" << row["avg_time_to_fill"].as<double>()
                      << ", TFI=" << row["tfi_score"].as<double>()
                      << ", Margin/Hire=$" << row["margin_per_hire"].as<double>()
                      << std::endl;
        }
        
    } catch (const std::exception &e) {
        std::cerr << "✗ Role snapshot failed: " << e.what() << std::endl;
        throw;
    }
}

int main() {
    std::cout << "========================================" << std::endl;
    std::cout << "company Metrics Snapshot" << std::endl;
    std::cout << "========================================" << std::endl;
    
    try {
        DbConfig config;
        pqxx::connection conn(config.getTargetConnectionString());
        
        std::cout << "Connected to database: " << conn.dbname() << std::endl;
        std::cout << "========================================\n" << std::endl;
        
        
        calculateAccountSnapshots(conn);
        calculateRoleSnapshots(conn);
        
        std::cout << "\n========================================" << std::endl;
        std::cout << "Snapshot complete!" << std::endl;
        std::cout << "========================================" << std::endl;
        
        return 0;
        
    } catch (const std::exception &e) {
        std::cerr << "\n========================================" << std::endl;
        std::cerr << "FATAL ERROR: " << e.what() << std::endl;
        std::cerr << "========================================" << std::endl;
        return 1;
    }
}