package com.debugallnight.mytodo.repository;

/** Projection: task counts per list. */
public interface ListTaskCounts {

    Long getListId();

    long getTaskCount();

    long getCompletedCount();
}
