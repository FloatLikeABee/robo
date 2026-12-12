package db

import "testing"

func TestReadingAnnotationTable(t *testing.T) {
	sqlDB := openMemorySQLite(t)
	if err := ensureTranSQLiteSchema(sqlDB); err != nil {
		t.Fatal(err)
	}
	var name string
	if err := sqlDB.QueryRow(`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'reading_annotation'`).Scan(&name); err != nil {
		t.Fatal(err)
	}
	if name != "reading_annotation" {
		t.Fatalf("table %s", name)
	}
}
