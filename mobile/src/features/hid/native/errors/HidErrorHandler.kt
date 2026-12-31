package com.jeremylaby.airmouse.hid.errors

import expo.modules.kotlin.exception.CodedException
import kotlinx.coroutines.CoroutineDispatcher
import kotlinx.coroutines.CoroutineExceptionHandler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch

// The one place errors go: logs them, recovers by what the operation was and reports them to JS.
// The recovery for each operation and the way to report come from the device, so this knows
// none of its parts.
// Recovery and reporting never throw back here, so an error cannot start a loop.
// Not thread-safe: call it only on the scope's single-threaded dispatcher.
internal class HidErrorHandler(
  private val onError: (HidOperation, CodedException) -> Unit,
  private val recoveries: Map<HidOperation, (CodedException) -> Unit>,
  dispatcher: CoroutineDispatcher,
) {
  // The scope all parts run in. Its handler is the last resort for errors no operation caught,
  // e.g. in a timer.
  val scope = CoroutineScope(
    SupervisorJob() + dispatcher + CoroutineExceptionHandler { _, error -> onUncaught(error) },
  )

  // A cancellation passes on, any other error is handled
  inline fun guard(operation: HidOperation, block: () -> Unit) =
    HidErrors.catching({ fail(operation, it) }, block)

  fun fail(operation: HidOperation, error: Exception) {
    HidErrors.log("${operation.value} failed", error)
    recoverAndReport(operation, HidInternalException(error))
  }

  // For an error the caller already handled
  fun report(operation: HidOperation, error: CodedException) {
    onError(operation, error)
  }

  private fun onUncaught(error: Throwable) {
    HidErrors.log("Uncaught error", error)
    if (!scope.isActive) return
    scope.launch {
      // Nothing may escape here, or the handler would run again and again
      HidErrors.catching({ HidErrors.log("Handling an uncaught error failed", it) }) {
        recoverAndReport(HidOperation.INTERNAL, HidInternalException(error))
      }
    }
  }

  private fun recoverAndReport(operation: HidOperation, error: CodedException) {
    HidErrors.catching({ HidErrors.log("Recovering from a ${operation.value} error failed", it) }) {
      recoveries[operation]?.invoke(error)
    }
    report(operation, error)
  }
}
